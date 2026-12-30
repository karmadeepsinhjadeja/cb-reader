'use client';

import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Cover({ src, alt, className, priority = false }: { src?: string | null; alt: string; className?: string; priority?: boolean }) {
  const [failed, setFailed] = useState(false);
  const source = src && !failed ? src : '/covers/placeholder.svg';
  return (
    <div className={cn('cover-frame relative overflow-hidden rounded-[3px] bg-panel shadow-cover', className)}>
      {/* A plain img keeps local SVG covers and provider URLs working without a proxy. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={source}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className="cover-image h-full w-full transition-transform duration-500 group-hover:scale-[1.025]"
      />
      {failed && <BookOpen className="absolute bottom-3 right-3 h-4 w-4 text-gold/70" aria-hidden />}
    </div>
  );
}
