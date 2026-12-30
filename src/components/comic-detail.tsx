'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Check, Heart, Pencil, Play, RefreshCw, Save, X } from 'lucide-react';
import type { ClientComic } from '@/types/library';
import { cn, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Cover } from '@/components/ui/cover';
import { Progress } from '@/components/ui/progress';

export function ComicDetail({ comic }: { comic: ClientComic }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({ title: comic.title, publisher: comic.publisher ?? '', description: comic.description ?? '', issueNumber: comic.issueNumber ?? '', releaseDate: comic.releaseDate?.slice(0, 10) ?? '', coverImage: comic.coverImage ?? '' });

  async function refresh() { await queryClient.invalidateQueries({ queryKey: ['library'] }); router.refresh(); }
  async function toggleFavorite() {
    setBusy(true);
    try { const response = await fetch('/api/favorites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comicId: comic.id }) }); if (!response.ok) throw new Error('Could not update favorite.'); await refresh(); } finally { setBusy(false); }
  }
  async function toggleRead() {
    setBusy(true);
    try { const response = await fetch(`/api/comics/${comic.id}/progress`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isCompleted: !comic.progress?.isCompleted }) }); if (!response.ok) throw new Error('Could not update reading status.'); await refresh(); } finally { setBusy(false); }
  }
  async function saveMetadata(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage(null);
    try {
      const response = await fetch(`/api/comics/${comic.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, publisher: form.publisher || null, description: form.description || null, issueNumber: form.issueNumber || null, releaseDate: form.releaseDate || null, coverImage: form.coverImage || null }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Could not save metadata.');
      setEditing(false); setMessage('Metadata saved. Future syncs will preserve your corrections.'); await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save metadata.'); } finally { setBusy(false); }
  }
  async function discover() {
    setBusy(true); setMessage(null);
    try {
      const response = await fetch(`/api/comics/${comic.id}/metadata`, { method: 'POST' });
      const result = await response.json() as { error?: string; needsReview?: boolean };
      if (!response.ok) throw new Error(result.error ?? 'No match found.');
      setMessage(result.needsReview ? 'A possible match was found, but it needs your review.' : 'Metadata and cover updated from the provider.'); await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Metadata discovery failed.'); } finally { setBusy(false); }
  }

  return <div className="mx-auto max-w-[1240px] px-5 py-8 sm:px-8 sm:py-12 lg:px-10">
    <Link href={comic.seriesSlug ? `/library/series/${comic.seriesSlug}` : '/'} className="inline-flex items-center gap-2 text-xs text-muted hover:text-gold"><ArrowLeft className="h-3.5 w-3.5" />{comic.seriesTitle ? `Back to ${comic.seriesTitle}` : 'Back to library'}</Link>
    <section className="mt-8 grid gap-9 border-b border-line pb-10 sm:grid-cols-[200px_1fr] sm:gap-12 lg:grid-cols-[250px_1fr] lg:gap-16">
      <Cover src={comic.coverImage} alt={`${comic.title} cover`} priority />
      <div className="flex flex-col justify-center">
        <p className="text-[10px] uppercase tracking-[.22em] text-gold">{comic.isStandalone ? 'Standalone comic' : 'Series issue'}</p>
        <h1 className="mt-3 font-display text-5xl leading-[1.02] tracking-[-.04em] text-cream sm:text-6xl">{comic.title}</h1>
        <p className="mt-4 text-sm text-muted">{comic.publisher ?? 'Publisher unknown'} <span className="mx-2 text-line">•</span> {formatDate(comic.releaseDate)}</p>
        {comic.description && <p className="mt-5 max-w-2xl text-sm leading-6 text-muted/90">{comic.description}</p>}
        {comic.progress && <div className="mt-6 max-w-sm"><div className="mb-2 flex justify-between text-[11px] text-muted"><span>{comic.progress.isCompleted ? 'Finished' : 'Reading progress'}</span><span>{comic.progress.progressPercentage}%</span></div><Progress value={comic.progress.progressPercentage} /></div>}
        <div className="mt-7 flex flex-wrap gap-3"><Button asChild size="lg"><Link href={`/reader/${comic.id}`}><Play className="h-4 w-4 fill-current" />{comic.progress && !comic.progress.isCompleted ? 'Continue reading' : 'Read comic'}</Link></Button><Button variant="outline" onClick={toggleFavorite} disabled={busy}><Heart className={cn('h-4 w-4', comic.favorite && 'fill-gold text-gold')} />{comic.favorite ? 'Favorited' : 'Favorite'}</Button><Button variant="ghost" onClick={toggleRead} disabled={busy}><Check className="h-4 w-4" />{comic.progress?.isCompleted ? 'Mark unread' : 'Mark read'}</Button></div>
      </div>
    </section>
    <section className="py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5"><div><h2 className="font-display text-3xl text-cream">About this comic</h2><p className="mt-1 text-xs text-muted">Metadata is cached in your private library</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={discover} disabled={busy || comic.metadataManuallyEdited}><RefreshCw className="h-3.5 w-3.5" />Find match</Button><Button variant="ghost" size="sm" onClick={() => setEditing((value) => !value)}>{editing ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}{editing ? 'Cancel' : 'Edit details'}</Button></div></div>
      {message && <p role="status" className="mt-5 rounded-md border border-gold/20 bg-gold/5 px-4 py-3 text-sm text-gold">{message}</p>}
      {editing ? <form onSubmit={saveMetadata} className="mt-6 grid gap-5 sm:grid-cols-2"><Field label="Title" value={form.title} onChange={(value) => setForm({ ...form, title: value })} /><Field label="Issue number" value={form.issueNumber} onChange={(value) => setForm({ ...form, issueNumber: value })} /><Field label="Publisher" value={form.publisher} onChange={(value) => setForm({ ...form, publisher: value })} /><Field label="Release date" type="date" value={form.releaseDate} onChange={(value) => setForm({ ...form, releaseDate: value })} /><div className="sm:col-span-2"><Field label="Description" value={form.description} onChange={(value) => setForm({ ...form, description: value })} multiline /></div><div className="sm:col-span-2"><Field label="Cover image URL or local path" value={form.coverImage} onChange={(value) => setForm({ ...form, coverImage: value })} /></div><Button type="submit" disabled={busy} className="w-fit"><Save className="h-4 w-4" />Save corrections</Button></form> : <dl className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2"><Detail label="Publisher" value={comic.publisher ?? 'Unknown'} /><Detail label="Release date" value={formatDate(comic.releaseDate)} /><Detail label="Issue" value={comic.issueNumber ?? 'Standalone'} /><Detail label="Metadata source" value={comic.metadataProvider === 'comicvine' ? 'Comic Vine' : comic.metadataProvider === 'metron' ? 'Metron' : 'Manual / local'} /><Detail label="Review status" value={comic.metadataReviewRequired ? 'Needs manual review' : comic.metadataManuallyEdited ? 'Manually corrected' : 'Not matched'} /><Detail label="Drive file" value={comic.fileName} /></dl>}
    </section>
  </div>;
}

function Field({ label, value, onChange, type = 'text', multiline = false }: { label: string; value: string; onChange: (value: string) => void; type?: string; multiline?: boolean }) {
  return <label className="block text-xs font-medium text-muted">{label}{multiline ? <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={4} className="mt-2 w-full rounded-md border border-line bg-panel p-3 text-sm text-cream focus:border-gold/50 focus:outline-none" /> : <input type={type} value={value} onChange={(event) => onChange(event.target.value)} className="mt-2 h-10 w-full rounded-md border border-line bg-panel px-3 text-sm text-cream focus:border-gold/50 focus:outline-none" />}</label>;
}
function Detail({ label, value }: { label: string; value: string }) { return <div><dt className="text-[10px] uppercase tracking-[.16em] text-muted/60">{label}</dt><dd className="mt-1.5 text-sm text-cream">{value}</dd></div>; }
