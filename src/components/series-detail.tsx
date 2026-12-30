'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, Heart, Play } from 'lucide-react';
import type { ClientComic, ClientSeries } from '@/types/library';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Cover } from '@/components/ui/cover';
import { Progress } from '@/components/ui/progress';
import { EmptyState } from '@/components/ui/empty-state';
import { SeriesMetadataEditor } from '@/components/series-metadata-editor';

export function SeriesDetail({ series }: { series: ClientSeries }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const nextIssue = series.issues.find((issue) => issue.progress && !issue.progress.isCompleted) ?? series.issues[0];

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['library'] });
    router.refresh();
  }
  async function toggleSeriesFavorite() {
    setBusy(series.id);
    try {
      const response = await fetch('/api/favorites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ seriesId: series.id }) });
      if (!response.ok) throw new Error('Could not update series favorite.');
      await refresh();
    } finally { setBusy(null); }
  }
  async function toggleIssueFavorite(issue: ClientComic) {
    setBusy(issue.id);
    try {
      const response = await fetch('/api/favorites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comicId: issue.id }) });
      if (!response.ok) throw new Error('Could not update issue favorite.');
      await refresh();
    } finally { setBusy(null); }
  }
  async function toggleRead(issue: ClientComic) {
    setBusy(issue.id);
    try {
      const response = await fetch(`/api/comics/${issue.id}/progress`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCompleted: !issue.progress?.isCompleted }),
      });
      if (!response.ok) throw new Error('Could not update reading status.');
      await refresh();
    } finally { setBusy(null); }
  }

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
      <Link href="/" className="inline-flex items-center gap-2 text-xs text-muted transition-colors hover:text-gold"><ArrowLeft className="h-3.5 w-3.5" /> Back to library</Link>
      <section className="mt-8 grid gap-8 border-b border-line pb-10 sm:grid-cols-[180px_1fr] sm:gap-10 lg:grid-cols-[220px_1fr] lg:gap-14">
        <div className="relative mx-auto w-40 sm:mx-0 sm:w-full"><div className="absolute -bottom-2 -right-2 h-full w-full rounded-[3px] border border-white/10 bg-[#181818]" /><Cover src={series.coverImage} alt={`${series.title} cover`} className="relative" priority /></div>
        <div className="flex flex-col justify-center">
          <p className="text-[10px] uppercase tracking-[.22em] text-gold">Comic series</p>
          <h1 className="mt-3 font-display text-5xl leading-none tracking-[-.04em] text-cream sm:text-6xl">{series.title}</h1>
          <p className="mt-4 text-sm text-muted">{series.publisher ?? 'Publisher unknown'} <span className="mx-2 text-line">•</span> {series.totalIssues} {series.totalIssues === 1 ? 'issue' : 'issues'}</p>
          {series.description && <p className="mt-5 max-w-2xl text-sm leading-6 text-muted/90">{series.description}</p>}
          <div className="mt-7 max-w-md"><div className="mb-2 flex justify-between text-[11px] text-muted"><span>Series progress</span><span>{series.progressPercentage}%</span></div><Progress value={series.progressPercentage} /></div>
          <div className="mt-7 flex flex-wrap gap-3">
            {nextIssue && <Button asChild><Link href={`/reader/${nextIssue.id}`}><Play className="h-4 w-4 fill-current" />{nextIssue.progress ? 'Continue series' : 'Start series'}<ArrowRight className="h-4 w-4" /></Link></Button>}
            <Button variant="outline" onClick={toggleSeriesFavorite} disabled={busy === series.id}><Heart className={cn('h-4 w-4', series.favorite && 'fill-gold text-gold')} />{series.favorite ? 'Favorited' : 'Add to favorites'}</Button>
          </div>
          <SeriesMetadataEditor series={series} />
        </div>
      </section>

      <section className="py-10">
        <div className="flex items-end justify-between border-b border-line pb-5"><div><h2 className="font-display text-3xl text-cream">Issues</h2><p className="mt-1 text-xs text-muted">Ordered by issue number, not filename</p></div><span className="text-xs text-muted">{series.issues.length} PDFs</span></div>
        {series.issues.length === 0 ? <div className="mt-8"><EmptyState title="This folder is empty" description="Add PDF issues to this Drive folder and synchronize your library to see them here." /></div> : <div className="mt-3 divide-y divide-line/70">{series.issues.map((issue, index) => {
          const isNext = nextIssue?.id === issue.id;
          return <div key={issue.id} className="group flex items-center gap-4 py-4 sm:gap-6">
            <span className="w-5 shrink-0 text-center font-display text-lg text-muted/50">{String(index).padStart(2, '0')}</span>
            <Link href={`/reader/${issue.id}`} className="shrink-0"><Cover src={issue.coverImage} alt="" className="w-12 shadow-none sm:w-14" /></Link>
            <div className="min-w-0 flex-1"><Link href={`/reader/${issue.id}`} className="block truncate font-display text-xl text-cream transition-colors group-hover:text-gold sm:text-2xl">{issue.title}</Link><div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted"><span>{issue.publisher ?? 'Publisher unknown'}</span>{issue.progress && <><span className="text-line">•</span><span>{issue.progress.isCompleted ? 'Finished' : `Page ${issue.progress.lastReadPage} of ${issue.progress.totalPages || '—'}`}</span></>}</div>{issue.progress && <Progress value={issue.progress.progressPercentage} className="mt-3 max-w-52" />}</div>
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              {isNext && <span className="mr-2 hidden text-[10px] uppercase tracking-wider text-gold lg:inline">Up next</span>}
              <button onClick={() => toggleRead(issue)} disabled={busy === issue.id} className={cn('flex h-9 w-9 items-center justify-center rounded-md border transition-colors', issue.progress?.isCompleted ? 'border-gold/40 bg-gold/10 text-gold' : 'border-line text-muted hover:border-gold/40 hover:text-gold')} title={issue.progress?.isCompleted ? 'Mark as unread' : 'Mark as read'} aria-label={issue.progress?.isCompleted ? `Mark ${issue.title} as unread` : `Mark ${issue.title} as read`}>{issue.progress?.isCompleted ? <CheckCircle2 className="h-4 w-4" /> : <Check className="h-4 w-4" />}</button>
              <button onClick={() => toggleIssueFavorite(issue)} disabled={busy === issue.id} className={cn('flex h-9 w-9 items-center justify-center rounded-md border transition-colors', issue.favorite ? 'border-gold/40 bg-gold/10 text-gold' : 'border-line text-muted hover:border-gold/40 hover:text-gold')} aria-label={issue.favorite ? `Unfavorite ${issue.title}` : `Favorite ${issue.title}`}><Heart className={cn('h-4 w-4', issue.favorite && 'fill-current')} /></button>
              <Button asChild size="sm" variant={isNext ? 'default' : 'outline'} className="ml-1 hidden sm:inline-flex"><Link href={`/reader/${issue.id}`}>{issue.progress && !issue.progress.isCompleted ? 'Resume' : 'Read'}<ArrowRight className="h-3.5 w-3.5" /></Link></Button>
            </div>
          </div>;
        })}</div>}
      </section>
      <div className="flex items-center gap-2 text-[11px] text-muted/60"><BookOpen className="h-3.5 w-3.5" /> Reading progress is saved to your private library.</div>
    </div>
  );
}
