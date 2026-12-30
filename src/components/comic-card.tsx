'use client';

import Link from 'next/link';
import { Heart, MoreHorizontal } from 'lucide-react';
import type { ClientComic } from '@/types/library';
import { cn } from '@/lib/utils';
import { Cover } from '@/components/ui/cover';
import { Progress } from '@/components/ui/progress';

export function ComicCard({ comic, onFavorite, favoriteBusy = false, className }: {
  comic: ClientComic;
  onFavorite?: (comic: ClientComic) => void;
  favoriteBusy?: boolean;
  className?: string;
}) {
  const href = comic.isStandalone ? `/reader/${comic.id}` : `/reader/${comic.id}`;
  return (
    <article className={cn('group relative min-w-0', className)}>
      <div className="relative">
        <Link href={href} className="block rounded-[3px] focus-visible:outline-gold" aria-label={`Read ${comic.title}`}>
          <Cover src={comic.coverImage} alt={`${comic.title} cover`} />
          <span className="pointer-events-none absolute inset-0 rounded-[3px] ring-1 ring-inset ring-white/10 transition-colors group-hover:ring-gold/40" />
        </Link>
        {onFavorite && (
          <button
            type="button"
            disabled={favoriteBusy}
            onClick={() => onFavorite(comic)}
            className={cn('absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition-all', comic.favorite ? 'border-gold/50 bg-gold text-[#1b1510] opacity-100' : 'border-white/20 bg-black/45 text-white/80 opacity-0 hover:text-gold group-hover:opacity-100 focus-visible:opacity-100')}
            aria-label={comic.favorite ? `Remove ${comic.title} from favorites` : `Add ${comic.title} to favorites`}
          >
            <Heart className={cn('h-3.5 w-3.5', comic.favorite && 'fill-current')} />
          </button>
        )}
        {comic.metadataReviewRequired && <span className="absolute bottom-2.5 left-2.5 rounded-sm bg-black/75 px-2 py-1 text-[9px] uppercase tracking-wider text-gold">Review match</span>}
      </div>
      <div className="pt-3.5">
        <div className="flex items-start justify-between gap-2">
          <Link href={href} className="min-w-0">
            <h3 className="truncate text-[13px] font-medium leading-5 text-cream transition-colors group-hover:text-gold">{comic.title}</h3>
          </Link>
          <Link href={`/comic/${comic.id}`} className="mt-0.5 shrink-0 text-muted/60 opacity-0 transition-opacity hover:text-gold group-hover:opacity-100" aria-label={`View details for ${comic.title}`}><MoreHorizontal className="h-4 w-4" /></Link>
        </div>
        <p className="mt-1 truncate text-[11px] text-muted">{comic.publisher ?? 'Publisher unknown'}{comic.seriesTitle && !comic.isStandalone ? ` · ${comic.seriesTitle}` : ''}</p>
        {comic.progress ? (
          <div className="mt-3">
            <Progress value={comic.progress.progressPercentage} />
            <p className="mt-1.5 text-[10px] text-muted/80">{comic.progress.isCompleted ? 'Finished' : `Page ${comic.progress.lastReadPage} of ${comic.progress.totalPages || '—'}`}</p>
          </div>
        ) : <p className="mt-3 text-[10px] uppercase tracking-[.12em] text-muted/50">Not started</p>}
      </div>
    </article>
  );
}
