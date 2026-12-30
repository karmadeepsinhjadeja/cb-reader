'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Pencil, Save, X } from 'lucide-react';
import type { ClientSeries } from '@/types/library';
import { Button } from '@/components/ui/button';

export function SeriesMetadataEditor({ series }: { series: ClientSeries }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState({ title: series.title, publisher: series.publisher ?? '', description: series.description ?? '', coverImage: series.coverImage ?? '' });

  async function save(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage(null);
    try {
      const response = await fetch(`/api/series/${series.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, publisher: form.publisher || null, description: form.description || null, coverImage: form.coverImage || null }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Could not save series details.');
      setOpen(false); setMessage('Series details saved and protected from future Drive renames.'); await queryClient.invalidateQueries({ queryKey: ['library'] }); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save series details.'); } finally { setBusy(false); }
  }

  return <div className="mt-5 max-w-2xl">{message && <p role="status" className="mb-3 text-xs text-gold">{message}</p>}<Button variant="ghost" size="sm" onClick={() => setOpen((value) => !value)}>{open ? <X className="h-3.5 w-3.5" /> : <Pencil className="h-3.5 w-3.5" />}{open ? 'Cancel editing' : 'Edit series details'}</Button>{open && <form onSubmit={save} className="mt-4 grid gap-4 rounded-md border border-line bg-panel/50 p-4 sm:grid-cols-2"><label className="text-xs text-muted">Title<input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-2 h-10 w-full rounded-md border border-line bg-ink px-3 text-sm text-cream" /></label><label className="text-xs text-muted">Publisher<input value={form.publisher} onChange={(event) => setForm({ ...form, publisher: event.target.value })} className="mt-2 h-10 w-full rounded-md border border-line bg-ink px-3 text-sm text-cream" /></label><label className="text-xs text-muted sm:col-span-2">Description<textarea value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows={3} className="mt-2 w-full rounded-md border border-line bg-ink p-3 text-sm text-cream" /></label><label className="text-xs text-muted sm:col-span-2">Cover image URL or local path<input value={form.coverImage} onChange={(event) => setForm({ ...form, coverImage: event.target.value })} className="mt-2 h-10 w-full rounded-md border border-line bg-ink px-3 text-sm text-cream" /></label><Button type="submit" size="sm" disabled={busy} className="w-fit"><Save className="h-3.5 w-3.5" />Save series details</Button></form>}</div>;
}
