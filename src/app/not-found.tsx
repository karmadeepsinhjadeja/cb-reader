import Link from 'next/link';
import { ArrowLeft, BookOpen } from 'lucide-react';

export default function NotFound() {
  return <main className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center"><BookOpen className="h-8 w-8 text-gold" /><p className="mt-6 text-[10px] uppercase tracking-[.22em] text-gold">404 · Missing page</p><h1 className="mt-3 font-display text-5xl text-cream">This story isn’t on the shelf.</h1><p className="mt-4 max-w-md text-sm leading-6 text-muted">It may have been removed from Drive, or the link may be incorrect.</p><Link href="/" className="mt-7 flex items-center gap-2 rounded-md bg-gold px-5 py-3 text-sm font-medium text-[#1b1510]"><ArrowLeft className="h-4 w-4" />Back to your library</Link></main>;
}
