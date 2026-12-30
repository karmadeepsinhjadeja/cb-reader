'use client';

import Link from 'next/link';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { ArrowRight, BookOpen, Check, Cloud, LockKeyhole, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/site-header';

export function LoginView({ demo, googleConfigured }: { demo: boolean; googleConfigured: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function googleSignIn() { setLoading(true); setError(null); try { await signIn('google', { callbackUrl: '/' }); } catch { setError('Google sign-in could not be started. Check the OAuth configuration.'); setLoading(false); } }
  async function demoSignIn() { setLoading(true); setError(null); const result = await signIn('demo', { email: 'demo@panel.library', password: 'demo', redirect: false }); if (result?.error) { setError('The demo library is not seeded yet. Run yarn setup and refresh.'); setLoading(false); } else { window.location.href = '/'; } }
  return <main className="grid min-h-screen bg-ink lg:grid-cols-[1.1fr_.9fr]">
    <section className="relative hidden overflow-hidden border-r border-line bg-panel p-12 lg:flex lg:flex-col lg:justify-between">
      <Logo />
      <div className="relative z-10 max-w-xl"><p className="flex items-center gap-3 text-[10px] uppercase tracking-[.22em] text-gold"><span className="h-px w-8 bg-gold/60" /> Your private comic room</p><h1 className="mt-6 font-display text-7xl leading-[.98] tracking-[-.05em] text-cream">Every story.<br /><span className="italic text-gold">Your shelf.</span></h1><p className="mt-6 max-w-md text-base leading-7 text-muted">A beautiful home for your digital comics. Discover, organize, and read—without giving up the files you already own.</p><div className="mt-10 space-y-4">{['Google Drive remains your file storage', 'Private, encrypted server-side connections', 'Pick up your reading on any device'].map((text) => <p key={text} className="flex items-center gap-3 text-sm text-muted"><span className="flex h-5 w-5 items-center justify-center rounded-full border border-gold/30"><Check className="h-3 w-3 text-gold" /></span>{text}</p>)}</div></div>
      <div className="relative z-10 flex items-center gap-3 text-[10px] uppercase tracking-[.18em] text-muted/60"><BookOpen className="h-4 w-4 text-gold/70" /> Read slowly. Collect boldly.</div>
      <div className="pointer-events-none absolute -bottom-24 -right-20 flex rotate-[-12deg] gap-5 opacity-35">{['secret-wars-1', 'batman-1', 'spider-man-1'].map((cover, index) => <img key={cover} src={`/covers/${cover}.svg`} alt="" className={`w-52 rounded-sm border border-gold/20 shadow-2xl ${index === 1 ? 'translate-y-12' : ''}`} />)}</div>
    </section>
    <section className="flex items-center justify-center px-6 py-12 sm:px-12"><div className="w-full max-w-md"><div className="mb-12 lg:hidden"><Logo /></div><p className="text-[10px] uppercase tracking-[.22em] text-gold">Welcome back</p><h2 className="mt-3 font-display text-5xl tracking-[-.04em] text-cream">Open your library</h2><p className="mt-4 text-sm leading-6 text-muted">Sign in with Google to connect your Comics folder, or explore the local demo collection.</p>
      <div className="mt-9 space-y-3">{googleConfigured && <Button size="lg" className="w-full" onClick={googleSignIn} disabled={loading}><Cloud className="h-4 w-4" />{loading ? 'Opening Google…' : 'Continue with Google'}<ArrowRight className="ml-auto h-4 w-4" /></Button>}{demo && <Button size="lg" variant={googleConfigured ? 'outline' : 'default'} className="w-full" onClick={demoSignIn} disabled={loading}><Sparkles className="h-4 w-4" />{loading ? 'Opening demo…' : 'Explore the demo library'}<ArrowRight className="ml-auto h-4 w-4" /></Button>}{!googleConfigured && !demo && <div className="rounded-md border border-red-900/50 bg-red-950/20 p-4 text-sm leading-6 text-red-200">Google OAuth is not configured. Add the environment variables documented in README.md.</div>}</div>
      {error && <p role="alert" className="mt-4 rounded-md border border-red-900/50 bg-red-950/20 p-3 text-xs leading-5 text-red-200">{error}</p>}
      <div className="mt-8 flex items-start gap-3 border-t border-line pt-6 text-xs leading-5 text-muted/70"><LockKeyhole className="mt-0.5 h-4 w-4 shrink-0 text-gold/70" /><p>Your Google tokens are encrypted and stored only on the server. Panel never asks you to make your Drive folder public.</p></div>
      <p className="mt-8 text-center text-[11px] text-muted/50">Panel · A personal digital comic library</p>
    </div></section>
  </main>;
}
