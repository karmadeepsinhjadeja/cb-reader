'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Heart } from 'lucide-react';
import type { ClientComic, ClientSeries, LibraryData } from '@/types/library';
import { EmptyState } from '@/components/ui/empty-state';
import { ComicCard } from '@/components/comic-card';
import { SeriesCard } from '@/components/series-card';

export function FavoritesView({ initialData }: { initialData: LibraryData }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<'all' | 'comics' | 'series'>('all');
  const comics = initialData.comics.filter((comic) => comic.favorite);
  const series = initialData.series.filter((item) => item.favorite);
  const visibleComics = tab === 'series' ? [] : comics;
  const visibleSeries = tab === 'comics' ? [] : series;

  async function toggleComic(comic: ClientComic) {
    setBusy(comic.id);
    try { const response = await fetch('/api/favorites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comicId: comic.id }) }); if (!response.ok) throw new Error('Could not update favorite.'); await queryClient.invalidateQueries({ queryKey: ['library'] }); router.refresh(); } finally { setBusy(null); }
  }
  async function toggleSeries(item: ClientSeries) {
    setBusy(item.id);
    try { const response = await fetch('/api/favorites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ seriesId: item.id }) }); if (!response.ok) throw new Error('Could not update favorite.'); await queryClient.invalidateQueries({ queryKey: ['library'] }); router.refresh(); } finally { setBusy(null); }
  }

  return <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
    <div className="flex flex-col gap-5 border-b border-line pb-7 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-[10px] uppercase tracking-[.22em] text-gold">Saved for later</p><h1 className="mt-2 font-display text-5xl tracking-[-.04em] text-cream sm:text-6xl">Your favorites</h1><p className="mt-3 text-sm text-muted">The stories and series you want close at hand.</p></div><div className="flex items-center gap-2 text-xs text-muted"><Heart className="h-4 w-4 fill-gold text-gold" />{comics.length + series.length} saved</div></div>
    <div className="mt-6 flex gap-1">{([['all', 'All'], ['comics', 'Comics'], ['series', 'Series']] as Array<['all' | 'comics' | 'series', string]>).map(([value, label]) => <button key={value} onClick={() => setTab(value)} className={`rounded-full px-4 py-2 text-xs ${tab === value ? 'bg-gold text-[#1b1510]' : 'text-muted hover:bg-white/5 hover:text-cream'}`}>{label}</button>)}</div>
    {comics.length + series.length === 0 ? <div className="mt-8"><EmptyState title="No favorites yet" description="Tap the heart on a cover or series to keep it here for later." actionLabel="Browse your library" onAction={() => router.push('/')} /></div> : visibleComics.length + visibleSeries.length === 0 ? <div className="mt-8"><EmptyState title={`No favorite ${tab}`} description="Try another favorites filter." /></div> : <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-5">{visibleSeries.map((item) => <SeriesCard key={item.id} series={item} onFavorite={toggleSeries} favoriteBusy={busy === item.id} />)}{visibleComics.map((comic) => <ComicCard key={comic.id} comic={comic} onFavorite={toggleComic} favoriteBusy={busy === comic.id} />)}</div>}
  </div>;
}
