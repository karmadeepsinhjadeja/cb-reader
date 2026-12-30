'use client';

import dynamic from 'next/dynamic';
import type { ClientComic } from '@/types/library';

const PdfReader = dynamic(() => import('./pdf-reader').then((module) => module.PdfReader), {
  ssr: false,
  loading: () => <div className="flex h-screen items-center justify-center bg-[#0b0b0b]"><div className="text-center"><div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-gold/20 border-t-gold" /><p className="mt-4 text-xs uppercase tracking-[.18em] text-muted">Preparing your reader</p></div></div>,
});

export function ReaderExperience(props: { comic: ClientComic; previous: { id: string; title: string } | null; next: { id: string; title: string } | null }) {
  return <PdfReader {...props} />;
}
