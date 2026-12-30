'use client';

import { Button } from '@/components/ui/button';

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 text-center"><p className="text-[10px] uppercase tracking-[.22em] text-gold">Something interrupted the story</p><h1 className="mt-4 font-display text-5xl text-cream">Let’s try that again.</h1><p className="mt-4 max-w-md text-sm leading-6 text-muted">Your library is safe. Reload this page or return to the bookshelf.</p><Button className="mt-7" onClick={reset}>Try again</Button></main>;
}
