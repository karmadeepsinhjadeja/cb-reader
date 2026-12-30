'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Search, X } from 'lucide-react';
import type { LibraryData } from '@/types/library';
import { Cover } from '@/components/ui/cover';
import { ComicCard } from '@/components/comic-card';
import { EmptyState } from '@/components/ui/empty-state';

export function SearchView({ data }: { data: LibraryData }) {
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!term) return { series: [], comics: [] };
    const matches = (values: Array<string | null | undefined>) => values.some((value) => value?.toLowerCase().includes(term));
    return {
      series: data.series.filter((series) => matches([series.title, series.publisher, series.description])),
      comics: data.comics.filter((comic) => matches([comic.title, comic.fileName, comic.issueNumber, comic.publisher, comic.description, comic.seriesTitle])),
    };
  }, [data.series, data.comics, term]);
  const count = results.series.length + results.comics.length;

  return <div className="mx-auto max-w-[1240px] px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
    <p className="text-[10px] uppercase tracking-[.22em] text-gold">Find your next story</p>
    <h1 className="mt-2 font-display text-5xl tracking-[-.04em] text-cream sm:text-6xl">Search the shelf</h1>
    <div className="relative mt-8"><Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-gold" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Title, issue number, publisher, or keyword…" className="h-16 w-full rounded-md border border-line bg-panel pl-14 pr-12 font-display text-xl text-cream placeholder:text-muted/50 focus:border-gold/50 focus:outline-none sm:text-2xl" />{query && <button onClick={() => setQuery('')} className="absolute right-4 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-white/5 hover:text-cream" aria-label="Clear search"><X className="h-4 w-4" /></button>}</div>
    {!term ? <div className="mt-12"><div className="flex items-center gap-2"><BookOpen className="h-4 w-4 text-gold" /><h2 className="font-display text-2xl text-cream">Browse a series</h2></div><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{data.series.map((series) => <Link key={series.id} href={`/library/series/${series.slug}`} className="group flex items-center gap-4 rounded-md border border-line bg-panel/40 p-4 transition-colors hover:border-gold/30"><Cover src={series.coverImage} alt="" className="w-12 shrink-0 shadow-none" /><div className="min-w-0 flex-1"><p className="truncate font-display text-xl text-cream group-hover:text-gold">{series.title}</p><p className="mt-1 text-xs text-muted">{series.totalIssues} issues · {series.publisher ?? 'Publisher unknown'}</p></div><ArrowRight className="h-4 w-4 text-muted/50 group-hover:text-gold" /></Link>)}</div><p className="mt-8 text-xs leading-5 text-muted/60">Search includes series titles, issue numbers, publishers, filenames, and descriptions.</p></div> : count === 0 ? <div className="mt-8"><EmptyState search title="No matching stories" description={`Nothing in your collection matches “${query}”. Try a series name, #1, or a publisher.`} actionLabel="Clear search" onAction={() => setQuery('')} /></div> : <div className="mt-10"><div className="flex items-center justify-between border-b border-line pb-4"><h2 className="font-display text-2xl text-cream">Results</h2><span className="text-xs text-muted">{count} {count === 1 ? 'match' : 'matches'}</span></div>{results.series.length > 0 && <section className="mt-7"><h3 className="text-[10px] uppercase tracking-[.18em] text-gold">Series</h3><div className="mt-3 grid gap-3 sm:grid-cols-2">{results.series.map((series) => <Link key={series.id} href={`/library/series/${series.slug}`} className="group flex items-center gap-4 rounded-md border border-line bg-panel/40 p-4 hover:border-gold/30"><Cover src={series.coverImage} alt="" className="w-12 shrink-0 shadow-none" /><div className="min-w-0 flex-1"><p className="truncate font-display text-xl text-cream group-hover:text-gold">{series.title}</p><p className="mt-1 text-xs text-muted">{series.totalIssues} issues · {series.publisher ?? 'Publisher unknown'}</p></div><ArrowRight className="h-4 w-4 text-muted/50 group-hover:text-gold" /></Link>)}</div></section>}{results.comics.length > 0 && <section className="mt-9"><h3 className="text-[10px] uppercase tracking-[.18em] text-gold">Comics & issues</h3><div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 xl:grid-cols-5">{results.comics.map((comic) => <ComicCard key={comic.id} comic={comic} />)}</div></section>}</div>}
  </div>;
}
