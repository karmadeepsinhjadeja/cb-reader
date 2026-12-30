'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, Clock3 } from 'lucide-react';
import type { LibraryData } from '@/types/library';
import { relativeTime } from '@/lib/utils';
import { Cover } from '@/components/ui/cover';
import { Progress } from '@/components/ui/progress';
import { EmptyState } from '@/components/ui/empty-state';

export function HistoryView({ data }: { data: LibraryData }) {
  const router = useRouter();
  const history = data.comics.filter((comic) => comic.progress).sort((a, b) => (b.progress?.lastOpenedAt ?? '').localeCompare(a.progress?.lastOpenedAt ?? ''));
  return <div className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
    <div className="border-b border-line pb-7"><p className="text-[10px] uppercase tracking-[.22em] text-gold">Pick up a story</p><h1 className="mt-2 font-display text-5xl tracking-[-.04em] text-cream sm:text-6xl">Reading history</h1><p className="mt-3 text-sm text-muted">Your place is saved, across every device.</p></div>
    {history.length === 0 ? <div className="mt-8"><EmptyState title="Your reading history is empty" description="Open a comic and Panel will remember the page you left on." actionLabel="Find a comic" onAction={() => router.push('/')} /></div> : <div className="mt-8 divide-y divide-line/70 border-y border-line/70">{history.map((comic) => <div key={comic.id} className="group flex items-center gap-4 py-5 sm:gap-6"><Link href={`/reader/${comic.id}`} className="shrink-0"><Cover src={comic.coverImage} alt="" className="w-14 shadow-none sm:w-16" /></Link><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><Link href={`/reader/${comic.id}`} className="truncate font-display text-2xl text-cream group-hover:text-gold">{comic.title}</Link>{comic.progress?.isCompleted && <span className="rounded-full border border-gold/30 px-2 py-0.5 text-[9px] uppercase tracking-wider text-gold">Finished</span>}</div><p className="mt-1 text-xs text-muted">{comic.publisher ?? 'Publisher unknown'} · Opened {relativeTime(comic.progress?.lastOpenedAt)}</p><div className="mt-3 flex max-w-md items-center gap-3"><Progress value={comic.progress?.progressPercentage ?? 0} className="flex-1" /><span className="shrink-0 text-[10px] text-muted">Page {comic.progress?.lastReadPage} / {comic.progress?.totalPages || '—'}</span></div></div><Link href={`/reader/${comic.id}`} className="flex h-10 shrink-0 items-center gap-2 rounded-md border border-line px-3 text-xs text-cream transition-colors hover:border-gold/40 hover:text-gold sm:px-4">{comic.progress?.isCompleted ? 'Read again' : 'Continue'}<ArrowRight className="h-3.5 w-3.5" /></Link></div>)}</div>}
    <div className="mt-8 flex items-center gap-2 text-[11px] text-muted/60"><Clock3 className="h-3.5 w-3.5" /> History is private to your account.</div>
  </div>;
}
