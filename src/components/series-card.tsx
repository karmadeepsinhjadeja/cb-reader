'use client';

import Link from 'next/link';
import { Heart } from 'lucide-react';
import type { ClientSeries } from '@/types/library';
import { cn } from '@/lib/utils';
import { Cover } from '@/components/ui/cover';
import { Progress } from '@/components/ui/progress';

export function SeriesCard({ series, onFavorite, favoriteBusy = false, className }: {
  series: ClientSeries;
  onFavorite?: (series: ClientSeries) => void;
  favoriteBusy?: boolean;
  className?: string;
}) {
  return (
    <article className={cn('group relative min-w-0', className)}>
      <div className="relative">
        <Link href={`/library/series/${series.slug}`} className="block rounded-[3px]" aria-label={`Open ${series.title} series`}>
          <div className="absolute -bottom-1.5 -right-1.5 h-full w-full rounded-[3px] border border-white/10 bg-[#181818]" />
          <Cover src={series.coverImage} alt={`${series.title} series cover`} className="relative" />
          <span className="pointer-events-none absolute inset-0 rounded-[3px] ring-1 ring-inset ring-white/10 transition-colors group-hover:ring-gold/40" />
        </Link>
        <span className="pointer-events-none absolute bottom-3 left-3 rounded-sm border border-white/15 bg-black/65 px-2 py-1 text-[10px] font-medium text-cream backdrop-blur-sm">{series.totalIssues} {series.totalIssues === 1 ? 'issue' : 'issues'}</span>
        {onFavorite && (
          <button type="button" disabled={favoriteBusy} onClick={() => onFavorite(series)} className={cn('absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition-all', series.favorite ? 'border-gold/50 bg-gold text-[#1b1510] opacity-100' : 'border-white/20 bg-black/45 text-white/80 opacity-0 hover:text-gold group-hover:opacity-100 focus-visible:opacity-100')} aria-label={series.favorite ? `Remove ${series.title} from favorites` : `Add ${series.title} to favorites`}>
            <Heart className={cn('h-3.5 w-3.5', series.favorite && 'fill-current')} />
          </button>
        )}
      </div>
      <div className="pt-4">
        <Link href={`/library/series/${series.slug}`}><h3 className="truncate font-display text-[19px] leading-6 text-cream transition-colors group-hover:text-gold">{series.title}</h3></Link>
        <p className="mt-1 truncate text-[11px] text-muted">{series.publisher ?? 'Publisher unknown'}</p>
        <div className="mt-3 flex items-center gap-3">
          <Progress value={series.progressPercentage} className="flex-1" />
          <span className="shrink-0 text-[10px] text-muted/70">{series.progressPercentage}%</span>
        </div>
      </div>
    </article>
  );
}
