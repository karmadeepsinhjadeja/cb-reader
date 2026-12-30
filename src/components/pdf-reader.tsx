'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, Columns2, Expand, RectangleHorizontal, RectangleVertical, HelpCircle, Minus, Plus, RotateCcw, Save, X } from 'lucide-react';
import type { ClientComic } from '@/types/library';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/site-header';
import { loadReaderPreferences } from '@/lib/preferences';

pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

type FitMode = 'width' | 'page' | 'free';
type ReaderLink = { id: string; title: string } | null;

export function PdfReader({ comic, previous, next }: { comic: ClientComic; previous: ReaderLink; next: ReaderLink }) {
  const router = useRouter();
  const viewportRef = useRef<HTMLDivElement>(null);
  const [pageNumber, setPageNumber] = useState(comic.progress?.lastReadPage ?? 1);
  const [numPages, setNumPages] = useState(comic.progress?.totalPages ?? 0);
  const [zoom, setZoom] = useState(1);
  const [fitMode, setFitMode] = useState<FitMode>('width');
  const [doublePage, setDoublePage] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [readerTheme, setReaderTheme] = useState<'dark' | 'sepia'>('dark');
  const [size, setSize] = useState({ width: 900, height: 700 });

  useEffect(() => {
    const preferences = loadReaderPreferences();
    setDoublePage(preferences.doublePage);
    setFitMode(preferences.fitMode);
    setReaderTheme(preferences.theme);
  }, []);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const update = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onFullscreen = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  }, []);

  const goToPage = useCallback((requested: number) => {
    const last = numPages || 1;
    let target = Math.max(1, Math.min(last, requested));
    if (doublePage && target % 2 === 0) target -= 1;
    setPageNumber(target);
  }, [doublePage, numPages]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); goToPage(pageNumber + (doublePage ? 2 : 1)); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); goToPage(pageNumber - (doublePage ? 2 : 1)); }
      if (event.key === 'Escape' && document.fullscreenElement) { void document.exitFullscreen(); }
      if (event.key.toLowerCase() === 'f') { event.preventDefault(); void toggleFullscreen(); }
      if (event.key === '+' || event.key === '=') setZoom((value) => Math.min(3, value + .15));
      if (event.key === '-') setZoom((value) => Math.max(.5, value - .15));
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    if (!numPages) return;
    setSaveState('saving');
    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/comics/${comic.id}/progress`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lastReadPage: pageNumber, totalPages: numPages }),
        });
        setSaveState(response.ok ? 'saved' : 'error');
      } catch { setSaveState('error'); }
    }, 450);
    return () => window.clearTimeout(timeout);
  }, [comic.id, numPages, pageNumber]);

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await viewportRef.current?.requestFullscreen();
    } catch { setError('Fullscreen is not available in this browser.'); }
  }

  function onDocumentLoad(pdf: PDFDocumentProxy) {
    setNumPages(pdf.numPages);
    setError(null);
    setPageNumber((current) => Math.max(1, Math.min(current, pdf.numPages)));
  }

  const visiblePages = doublePage && numPages > 1
    ? [pageNumber % 2 === 0 ? pageNumber - 1 : pageNumber, (pageNumber % 2 === 0 ? pageNumber - 1 : pageNumber) + 1].filter((page) => page <= numPages)
    : [pageNumber];
  const availableWidth = Math.max(260, size.width - 48);
  const pageWidth = fitMode === 'width' ? Math.max(180, (availableWidth - (doublePage ? 18 : 0)) / (doublePage ? 2 : 1)) * zoom : undefined;
  const pageHeight = fitMode === 'page' ? Math.max(280, size.height - 150) * zoom : undefined;
  const pageProps = fitMode === 'free' ? { scale: zoom } : pageHeight ? { height: pageHeight } : { width: pageWidth ?? 600 };

  return <div className={cn('flex h-screen min-h-[560px] flex-col overflow-hidden bg-[#0b0b0b] text-cream', readerTheme === 'sepia' && 'reader-sepia')}>
    <header className="z-20 flex min-h-16 shrink-0 items-center gap-3 border-b border-white/10 bg-[#111111] px-3 sm:px-5">
      <Link href={`/comic/${comic.id}`} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted hover:bg-white/5 hover:text-cream" aria-label="Exit reader"><ArrowLeft className="h-4 w-4" /></Link>
      <div className="hidden sm:block"><Logo /></div>
      <div className="min-w-0 flex-1 border-l border-white/10 pl-3 sm:pl-5"><p className="truncate text-sm font-medium text-cream">{comic.title}</p><p className="mt-0.5 truncate text-[10px] uppercase tracking-[.14em] text-muted">{comic.seriesTitle ?? 'Standalone comic'}</p></div>
      <div className="flex shrink-0 items-center gap-1">
        {previous ? <Link href={`/reader/${previous.id}`} className="flex h-9 items-center gap-1 rounded-md px-2 text-xs text-muted hover:bg-white/5 hover:text-cream" title={`Previous: ${previous.title}`}><ChevronLeft className="h-4 w-4" /><span className="hidden lg:inline">Previous</span></Link> : <span className="hidden h-9 items-center px-2 text-xs text-muted/30 lg:flex">Previous</span>}
        {next ? <Link href={`/reader/${next.id}`} className="flex h-9 items-center gap-1 rounded-md px-2 text-xs text-muted hover:bg-white/5 hover:text-cream" title={`Next: ${next.title}`}><span className="hidden lg:inline">Next</span><ChevronRight className="h-4 w-4" /></Link> : <span className="hidden h-9 items-center px-2 text-xs text-muted/30 lg:flex">Next</span>}
        <button onClick={() => setShortcutsOpen((value) => !value)} className="ml-1 flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-white/5 hover:text-cream" aria-label="Keyboard shortcuts"><HelpCircle className="h-4 w-4" /></button>
      </div>
    </header>

    <div className="z-10 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/10 bg-[#151515] px-3 py-2.5 sm:px-5">
      <div className="flex items-center gap-1">
        <button onClick={() => goToPage(pageNumber - (doublePage ? 2 : 1))} disabled={pageNumber <= 1} className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-white/5 hover:text-cream disabled:opacity-30" aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
        <div className="flex items-center gap-2 px-1 text-xs text-muted"><input aria-label="Current page" type="number" min={1} max={numPages || 1} value={pageNumber} onChange={(event) => goToPage(Number(event.target.value))} className="h-8 w-12 rounded border border-white/15 bg-black/20 px-2 text-center text-cream [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none" /><span>/ {numPages || '—'}</span></div>
        <button onClick={() => goToPage(pageNumber + (doublePage ? 2 : 1))} disabled={numPages > 0 && pageNumber >= numPages} className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-white/5 hover:text-cream disabled:opacity-30" aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <span className="hidden h-5 w-px bg-white/10 sm:block" />
      <div className="flex items-center gap-1">
        <ToolButton label="Single page" active={!doublePage} onClick={() => { setDoublePage(false); goToPage(pageNumber); }}><span className="text-xs">1</span></ToolButton>
        <ToolButton label="Double page" active={doublePage} onClick={() => { setDoublePage(true); goToPage(pageNumber % 2 === 0 ? pageNumber - 1 : pageNumber); }}><Columns2 className="h-4 w-4" /></ToolButton>
      </div>
      <span className="hidden h-5 w-px bg-white/10 sm:block" />
      <div className="flex items-center gap-1">
        <ToolButton label="Fit to width" active={fitMode === 'width'} onClick={() => setFitMode('width')}><RectangleHorizontal className="h-4 w-4" /></ToolButton>
        <ToolButton label="Fit to page" active={fitMode === 'page'} onClick={() => setFitMode('page')}><RectangleVertical className="h-4 w-4" /></ToolButton>
        <ToolButton label="Actual size" active={fitMode === 'free'} onClick={() => setFitMode('free')}><RotateCcw className="h-4 w-4" /></ToolButton>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <button onClick={() => setZoom((value) => Math.max(.5, value - .15))} className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-white/5 hover:text-cream" aria-label="Zoom out"><Minus className="h-4 w-4" /></button><span className="w-10 text-center text-[11px] text-muted">{Math.round(zoom * 100)}%</span><button onClick={() => setZoom((value) => Math.min(3, value + .15))} className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-white/5 hover:text-cream" aria-label="Zoom in"><Plus className="h-4 w-4" /></button>
        <button onClick={toggleFullscreen} className="ml-1 flex h-8 items-center gap-2 rounded-md border border-white/15 px-3 text-xs text-muted hover:border-gold/40 hover:text-cream"><Expand className="h-3.5 w-3.5" /><span className="hidden sm:inline">{fullscreen ? 'Exit fullscreen' : 'Fullscreen'}</span></button>
      </div>
    </div>

    {shortcutsOpen && <div className="absolute right-4 top-32 z-30 w-64 rounded-md border border-white/15 bg-panel p-4 shadow-2xl"><div className="flex items-center justify-between"><p className="text-sm font-medium">Keyboard shortcuts</p><button onClick={() => setShortcutsOpen(false)}><X className="h-4 w-4 text-muted" /></button></div><div className="mt-3 space-y-2 text-xs text-muted"><Shortcut keys="← →" label="Previous / next page" /><Shortcut keys="F" label="Toggle fullscreen" /><Shortcut keys="+ / −" label="Zoom in / out" /><Shortcut keys="Esc" label="Exit fullscreen" /></div></div>}

    <main ref={viewportRef} className="relative min-h-0 flex-1 overflow-auto bg-[#0b0b0b] px-6 py-6">
      {error ? <div className="flex h-full flex-col items-center justify-center text-center"><p className="font-display text-3xl">This page couldn't be opened</p><p className="mt-3 max-w-md text-sm leading-6 text-muted">{error}</p><div className="mt-6 flex gap-3"><button onClick={() => window.location.reload()} className="rounded-md bg-gold px-4 py-2 text-sm font-medium text-[#1b1510]">Try again</button><Link href={`/comic/${comic.id}`} className="rounded-md border border-white/15 px-4 py-2 text-sm text-cream">Back to details</Link></div></div> : <Document file={`/api/comics/${comic.id}/pdf`} onLoadSuccess={onDocumentLoad} onLoadError={(loadError) => setError(loadError.message)} loading={<div className="flex h-full items-center justify-center"><div className="text-center"><div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-gold/20 border-t-gold" /><p className="mt-4 text-xs uppercase tracking-[.18em] text-muted">Opening your comic</p></div></div>}>
        <div className={cn('mx-auto flex w-fit items-start justify-center gap-[18px]', fitMode === 'free' && 'min-w-full')}>
          {visiblePages.map((page) => <Page key={page} pageNumber={page} {...pageProps} renderTextLayer={false} renderAnnotationLayer={false} loading={<div className="flex min-h-96 min-w-64 items-center justify-center bg-panel text-xs text-muted">Rendering page {page}…</div>} className="shadow-2xl" />)}
        </div>
      </Document>}
    </main>
    <footer className="flex min-h-9 shrink-0 items-center justify-between border-t border-white/10 bg-[#111111] px-4 text-[10px] uppercase tracking-[.12em] text-muted/70"><span>Page {pageNumber} of {numPages || '—'}</span><span className="flex items-center gap-1.5">{saveState === 'saving' ? <><Save className="h-3 w-3 animate-pulse" /> Saving progress</> : saveState === 'error' ? 'Progress not saved' : <><Check className="h-3 w-3 text-gold" /> Progress saved</>}</span></footer>
  </div>;
}

function ToolButton({ label, active, onClick, children }: { label: string; active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} title={label} aria-label={label} aria-pressed={active} className={cn('flex h-8 w-8 items-center justify-center rounded-md transition-colors', active ? 'bg-gold/15 text-gold' : 'text-muted hover:bg-white/5 hover:text-cream')}>{children}</button>;
}
function Shortcut({ keys, label }: { keys: string; label: string }) { return <div className="flex items-center justify-between gap-3"><kbd className="rounded border border-white/15 px-2 py-1 text-[10px] text-cream">{keys}</kbd><span>{label}</span></div>; }
