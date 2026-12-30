'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Grid2X2, LibraryBig, List, Play, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import type { ClientComic, ClientSeries, LibraryData } from '@/types/library';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Cover } from '@/components/ui/cover';
import { Progress } from '@/components/ui/progress';
import { EmptyState } from '@/components/ui/empty-state';
import { ComicCard } from '@/components/comic-card';
import { SeriesCard } from '@/components/series-card';

type Filter = 'all' | 'series' | 'standalone';
type Sort = 'title' | 'recent' | 'progress';

export function LibraryHome({ initialData }: { initialData: LibraryData }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: ['library', initialData.user.id],
    queryFn: async () => {
      const response = await fetch('/api/library');
      if (!response.ok) throw new Error('Could not load your library.');
      return await response.json() as LibraryData;
    },
    initialData,
  });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('title');
  const [view, setView] = useState<'grid' | 'shelf'>('grid');
  const [busy, setBusy] = useState<string | null>(null);

  const standalone = useMemo(() => data.comics.filter((comic) => comic.isStandalone), [data.comics]);
  const collection = useMemo(() => {
    const term = query.trim().toLowerCase();
    const matches = (title: string, publisher: string | null) => !term || title.toLowerCase().includes(term) || publisher?.toLowerCase().includes(term);
    const seriesItems = filter === 'standalone' ? [] : data.series.filter((series) => matches(series.title, series.publisher));
    const comicItems = filter === 'series' ? [] : standalone.filter((comic) => matches(comic.title, comic.publisher));
    const compare = (a: { title: string; createdAt: string; progressPercentage?: number }, b: { title: string; createdAt: string; progressPercentage?: number }) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      if (sort === 'progress') return (b.progressPercentage ?? 0) - (a.progressPercentage ?? 0) || a.title.localeCompare(b.title);
      return b.createdAt.localeCompare(a.createdAt) || a.title.localeCompare(b.title);
    };
    return {
      series: [...seriesItems].sort(compare),
      comics: [...comicItems].sort(compare),
    };
  }, [data.series, standalone, query, filter, sort]);
  const itemCount = collection.series.length + collection.comics.length;

  async function toggleFavoriteComic(comic: ClientComic) {
    setBusy(comic.id);
    try {
      const response = await fetch('/api/favorites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comicId: comic.id }) });
      if (!response.ok) throw new Error('Could not update favorite.');
      await queryClient.invalidateQueries({ queryKey: ['library'] });
      router.refresh();
    } finally { setBusy(null); }
  }
  async function toggleFavoriteSeries(series: ClientSeries) {
    setBusy(series.id);
    try {
      const response = await fetch('/api/favorites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ seriesId: series.id }) });
      if (!response.ok) throw new Error('Could not update favorite.');
      await queryClient.invalidateQueries({ queryKey: ['library'] });
      router.refresh();
    } finally { setBusy(null); }
  }

  const continueItem = data.continueReading[0];
  const nextItem = continueItem ?? data.comics.find((comic) => !comic.progress?.isCompleted) ?? data.comics[0];

  return (
    <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-10">
      <section className="border-b border-line/70 py-10 sm:py-14 lg:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_.85fr] lg:gap-16">
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45 }}>
            <div className="mb-5 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[.22em] text-gold"><span className="h-px w-8 bg-gold/60" /> Your private collection</div>
            <h1 className="text-balance font-display text-[48px] leading-[.98] tracking-[-.045em] text-cream sm:text-[64px] lg:text-[72px]">Every story.<br /><span className="italic text-gold">Your shelf.</span></h1>
            <p className="mt-6 max-w-md text-sm leading-6 text-muted sm:text-[15px]">A quiet place for the comics you love. Your Drive keeps the files; Panel keeps the stories organized.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3">
              <Stat value={data.stats.totalComics} label="comics" />
              <Stat value={data.stats.totalSeries} label="series" />
              <Stat value={data.stats.readComics} label="finished" />
            </div>
          </motion.div>
          {nextItem ? (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45, delay: .08 }} className="relative overflow-hidden rounded-lg border border-line bg-panel/70 p-5 sm:p-6">
              <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full border border-gold/10" />
              <div className="relative flex items-center justify-between gap-4">
                <span className="text-[10px] font-medium uppercase tracking-[.18em] text-gold">{continueItem ? 'Continue reading' : 'Start a new story'}</span>
                <Sparkles className="h-4 w-4 text-gold/60" />
              </div>
              <div className="relative mt-5 flex gap-5">
                <Link href={`/reader/${nextItem.id}`} className="group shrink-0"><Cover src={nextItem.coverImage} alt={`${nextItem.title} cover`} className="w-[92px] sm:w-[108px]" priority /></Link>
                <div className="flex min-w-0 flex-1 flex-col justify-center py-1">
                  <p className="truncate font-display text-[22px] leading-7 text-cream">{nextItem.title}</p>
                  <p className="mt-1 truncate text-xs text-muted">{nextItem.publisher ?? 'Publisher unknown'}</p>
                  {nextItem.progress ? <><Progress value={nextItem.progress.progressPercentage} className="mt-5" /><p className="mt-2 text-[11px] text-muted">Page {nextItem.progress.lastReadPage} of {nextItem.progress.totalPages || '—'} · {nextItem.progress.progressPercentage}%</p></> : <p className="mt-5 text-[11px] uppercase tracking-[.12em] text-muted/60">Ready when you are</p>}
                  <Button asChild size="sm" className="mt-5 w-fit"><Link href={`/reader/${nextItem.id}`}><Play className="h-3.5 w-3.5 fill-current" />{continueItem ? 'Pick up reading' : 'Start reading'}<ArrowRight className="h-3.5 w-3.5" /></Link></Button>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="rounded-lg border border-dashed border-line bg-panel/40 p-8 text-center"><BookOpen className="mx-auto h-7 w-7 text-gold" /><p className="mt-4 font-display text-2xl">Your shelf is waiting.</p><p className="mt-2 text-sm text-muted">Connect Google Drive to discover your first comic.</p><Button asChild className="mt-5"><Link href="/settings">Connect Drive</Link></Button></div>
          )}
        </div>
      </section>

      <section className="py-10 sm:py-12">
        <div className="flex flex-col gap-5 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div><div className="flex items-center gap-2"><LibraryBig className="h-4 w-4 text-gold" /><h2 className="font-display text-[28px] tracking-[-.02em] text-cream">The collection</h2></div><p className="mt-1 text-xs text-muted">{itemCount} {itemCount === 1 ? 'title' : 'titles'} on your shelf</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-0 flex-1 sm:w-56 sm:flex-none"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Filter your shelf" className="h-9 w-full rounded-md border border-line bg-panel pl-9 pr-3 text-xs text-cream placeholder:text-muted/60 focus:border-gold/50 focus:outline-none" /></label>
            <div className="relative"><SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" /><select value={sort} onChange={(event) => setSort(event.target.value as Sort)} className="h-9 appearance-none rounded-md border border-line bg-panel pl-9 pr-8 text-xs text-muted focus:border-gold/50 focus:outline-none"><option value="title">Title A–Z</option><option value="recent">Recently added</option><option value="progress">Reading progress</option></select></div>
            <div className="flex rounded-md border border-line p-0.5"><button onClick={() => setView('grid')} className={cn('flex h-8 w-8 items-center justify-center rounded-[4px]', view === 'grid' ? 'bg-card text-gold' : 'text-muted')} aria-label="Grid view"><Grid2X2 className="h-3.5 w-3.5" /></button><button onClick={() => setView('shelf')} className={cn('flex h-8 w-8 items-center justify-center rounded-[4px]', view === 'shelf' ? 'bg-card text-gold' : 'text-muted')} aria-label="Bookshelf view"><List className="h-3.5 w-3.5" /></button></div>
          </div>
        </div>
        <div className="mt-5 flex gap-1 overflow-x-auto no-scrollbar">
          {([['all', 'All'], ['series', 'Series'], ['standalone', 'Standalone']] as Array<[Filter, string]>).map(([value, label]) => <button key={value} onClick={() => setFilter(value)} className={cn('shrink-0 rounded-full px-4 py-2 text-xs transition-colors', filter === value ? 'bg-gold text-[#1b1510]' : 'text-muted hover:bg-white/5 hover:text-cream')}>{label}{value === 'series' ? ` · ${data.series.length}` : value === 'standalone' ? ` · ${standalone.length}` : ''}</button>)}
        </div>
        {isError ? <div className="mt-8"><EmptyState title="We couldn't open the shelf" description="Your library could not be loaded. Check your connection and try again." /></div> : itemCount === 0 ? <div className="mt-8"><EmptyState search={Boolean(query)} title={query ? 'No stories found' : 'A fresh, empty shelf'} description={query ? `Nothing matches “${query}”. Try another title or publisher.` : 'Connect your Comics folder in Settings and synchronize to fill this space.'} actionLabel={query ? 'Clear filter' : 'Open settings'} onAction={() => query ? setQuery('') : router.push('/settings')} /></div> : (
          <div className={cn('mt-8 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-5', view === 'shelf' && 'bookshelf-grid gap-y-12')}>
            {collection.series.map((series) => <SeriesCard key={series.id} series={series} onFavorite={toggleFavoriteSeries} favoriteBusy={busy === series.id} />)}
            {collection.comics.map((comic) => <ComicCard key={comic.id} comic={comic} onFavorite={toggleFavoriteComic} favoriteBusy={busy === comic.id} />)}
          </div>
        )}
      </section>

      {data.recentlyAdded.length > 0 && <section className="border-t border-line/70 py-10"><div className="flex items-center justify-between"><div><p className="text-[10px] uppercase tracking-[.2em] text-gold">Fresh off the Drive</p><h2 className="mt-1 font-display text-2xl text-cream">Recently added</h2></div><Link href="/history" className="text-xs text-muted hover:text-gold">Reading history <ArrowRight className="ml-1 inline h-3 w-3" /></Link></div><div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">{data.recentlyAdded.slice(0, 4).map((comic) => <Link key={comic.id} href={`/reader/${comic.id}`} className="group flex items-center gap-3 rounded-md border border-line/70 bg-panel/40 p-3 transition-colors hover:border-gold/30"><Cover src={comic.coverImage} alt="" className="w-10 shrink-0 shadow-none" /><div className="min-w-0"><p className="truncate text-xs font-medium text-cream group-hover:text-gold">{comic.title}</p><p className="mt-1 truncate text-[10px] text-muted">{comic.publisher ?? 'Publisher unknown'}</p></div></Link>)}</div></section>}
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return <div className="flex items-baseline gap-2"><span className="font-display text-2xl text-cream">{value}</span><span className="text-[11px] uppercase tracking-[.12em] text-muted">{label}</span></div>;
}
