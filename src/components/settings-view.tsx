'use client';

import { useEffect, useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Cloud, FolderOpen, KeyRound, Library, RefreshCw, Save, ShieldCheck, UserRound } from 'lucide-react';
import type { LibraryData } from '@/types/library';
import { cn, initials, relativeTime } from '@/lib/utils';
import { DEFAULT_READER_PREFERENCES, loadReaderPreferences, saveReaderPreferences, type ReaderPreferences } from '@/lib/preferences';
import { Button } from '@/components/ui/button';

export function SettingsView({ data, googleConfigured, comicVineConfigured, metronConfigured }: {
  data: LibraryData;
  googleConfigured: boolean;
  comicVineConfigured: boolean;
  metronConfigured: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [folders, setFolders] = useState<Array<{ id: string; name: string }>>([]);
  const [folderOpen, setFolderOpen] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState('');
  const [preferences, setPreferences] = useState<ReaderPreferences>(DEFAULT_READER_PREFERENCES);

  useEffect(() => { setPreferences(loadReaderPreferences()); }, []);

  async function sync() {
    setSyncing(true); setMessage(null);
    try {
      const response = await fetch('/api/drive/sync', { method: 'POST' });
      const result = await response.json() as { error?: string; demo?: boolean; discoveredComics?: number; added?: number; removed?: number };
      if (!response.ok) throw new Error(result.error ?? 'Synchronization failed.');
      setMessage(result.demo ? 'Demo library is ready. Connect Google Drive to sync your own PDFs.' : `Sync complete · ${result.discoveredComics ?? 0} comics discovered, ${result.added ?? 0} added, ${result.removed ?? 0} removed.`);
      await queryClient.invalidateQueries({ queryKey: ['library'] }); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Synchronization failed.'); } finally { setSyncing(false); }
  }
  async function chooseFolder() {
    setMessage(null);
    try {
      const response = await fetch('/api/drive/root');
      const result = await response.json() as { error?: string; folders?: Array<{ id: string; name: string }> };
      if (!response.ok) throw new Error(result.error ?? 'Could not list folders.');
      setFolders(result.folders ?? []); setFolderOpen(true);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not list folders.'); }
  }
  async function saveFolder() {
    const folder = folders.find((item) => item.id === selectedFolder);
    if (!folder) return;
    setSyncing(true); setMessage(null);
    try {
      const response = await fetch('/api/drive/root', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rootFolderId: folder.id, rootFolderName: folder.name }) });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? 'Could not select folder.');
      setMessage(`Comics root set to ${folder.name}. Run a sync to discover your collection.`); setFolderOpen(false); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not select folder.'); } finally { setSyncing(false); }
  }
  async function disconnect() {
    setSyncing(true); setMessage(null);
    try { const response = await fetch('/api/drive/disconnect', { method: 'POST' }); if (!response.ok) throw new Error('Could not disconnect Drive.'); setMessage('Google Drive disconnected. Your library metadata and reading progress are preserved.'); router.refresh(); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not disconnect Drive.'); } finally { setSyncing(false); }
  }
  function savePreferences() { saveReaderPreferences(preferences); setMessage('Reader preferences saved on this device.'); }

  return <div className="mx-auto max-w-[1120px] px-5 py-10 sm:px-8 sm:py-14 lg:px-10">
    <div className="border-b border-line pb-7"><p className="text-[10px] uppercase tracking-[.22em] text-gold">Make it yours</p><h1 className="mt-2 font-display text-5xl tracking-[-.04em] text-cream sm:text-6xl">Settings</h1><p className="mt-3 text-sm text-muted">Your Drive, your reading rhythm, your private library.</p></div>
    {message && <p role="status" className="mt-6 rounded-md border border-gold/20 bg-gold/5 px-4 py-3 text-sm text-gold">{message}</p>}

    <section className="mt-10 border-b border-line pb-10"><SectionHeading icon={Cloud} title="Google Drive" description="The original PDFs stay in your Drive. Panel only reads and presents them." /><div className="mt-6 rounded-lg border border-line bg-panel/50 p-5 sm:p-6"><div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', data.drive.connected ? 'bg-emerald-400' : 'bg-gold')} /><div><p className="text-sm font-medium text-cream">{data.drive.mode === 'demo' ? 'Local demo library' : data.drive.connected ? 'Google Drive connected' : 'Google Drive not connected'}</p><p className="mt-1 text-xs leading-5 text-muted">{data.drive.rootFolderName ?? 'No Comics root folder selected'}{data.drive.lastSyncedAt ? ` · Synced ${relativeTime(data.drive.lastSyncedAt)}` : ''}</p></div></div><div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={sync} disabled={syncing}><RefreshCw className={cn('h-3.5 w-3.5', syncing && 'animate-spin')} />Sync library</Button>{googleConfigured && data.drive.mode !== 'demo' && <Button variant="ghost" size="sm" onClick={chooseFolder}><FolderOpen className="h-3.5 w-3.5" />Choose folder</Button>}{googleConfigured && <Button variant="ghost" size="sm" onClick={() => signIn('google', { callbackUrl: '/settings' })}><KeyRound className="h-3.5 w-3.5" />Reconnect</Button>}</div></div>
      {!googleConfigured && <div className="mt-5 rounded-md border border-gold/20 bg-gold/5 p-4 text-xs leading-5 text-muted"><span className="font-medium text-gold">Demo mode active.</span> Add Google OAuth credentials to the server environment to connect your private Drive. No credentials are needed to explore this demo.</div>}
      {folderOpen && <div className="mt-5 flex flex-col gap-3 rounded-md border border-line bg-ink p-4 sm:flex-row sm:items-center"><select value={selectedFolder} onChange={(event) => setSelectedFolder(event.target.value)} className="h-10 flex-1 rounded-md border border-line bg-panel px-3 text-sm text-cream"><option value="">Select a folder…</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select><Button size="sm" onClick={saveFolder} disabled={!selectedFolder || syncing}>Use this folder</Button></div>}
      {data.drive.mode !== 'demo' && data.drive.connected && <button onClick={disconnect} className="mt-5 text-xs text-muted underline decoration-line underline-offset-4 hover:text-red-300">Disconnect Google Drive</button>}
    </div></section>

    <section className="mt-10 border-b border-line pb-10"><SectionHeading icon={UserRound} title="Account" description="Your session and library identity." /><div className="mt-6 flex items-center gap-4 rounded-lg border border-line bg-panel/50 p-5"><span className="flex h-12 w-12 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-sm font-semibold text-gold">{data.user.image ? <img src={data.user.image} alt="" className="h-full w-full rounded-full object-cover" /> : initials(data.user.name)}</span><div><p className="text-sm font-medium text-cream">{data.user.name ?? 'Comic reader'}</p><p className="mt-1 text-xs text-muted">{data.user.email}</p></div><ShieldCheck className="ml-auto h-5 w-5 text-gold/70" /></div></section>

    <section className="mt-10 border-b border-line pb-10"><SectionHeading icon={Library} title="Reading preferences" description="Saved locally on this device. Your last-read page always syncs to your account." /><div className="mt-6 grid gap-5 sm:grid-cols-3"><label className="text-xs font-medium text-muted">Default layout<select value={preferences.doublePage ? 'double' : 'single'} onChange={(event) => setPreferences({ ...preferences, doublePage: event.target.value === 'double' })} className="mt-2 h-10 w-full rounded-md border border-line bg-panel px-3 text-sm text-cream"><option value="single">Single page</option><option value="double">Double page</option></select></label><label className="text-xs font-medium text-muted">Initial fit<select value={preferences.fitMode} onChange={(event) => setPreferences({ ...preferences, fitMode: event.target.value as ReaderPreferences['fitMode'] })} className="mt-2 h-10 w-full rounded-md border border-line bg-panel px-3 text-sm text-cream"><option value="width">Fit to width</option><option value="page">Fit to page</option><option value="free">Actual size</option></select></label><label className="text-xs font-medium text-muted">Reader theme<select value={preferences.theme} onChange={(event) => setPreferences({ ...preferences, theme: event.target.value as ReaderPreferences['theme'] })} className="mt-2 h-10 w-full rounded-md border border-line bg-panel px-3 text-sm text-cream"><option value="dark">Midnight</option><option value="sepia">Sepia</option></select></label></div><Button variant="outline" size="sm" className="mt-5" onClick={savePreferences}><Save className="h-3.5 w-3.5" />Save preferences</Button></section>

    <section className="mt-10"><SectionHeading icon={ShieldCheck} title="Metadata & security" description="Provider credentials and Drive tokens never enter the browser bundle." /><div className="mt-6 grid gap-4 sm:grid-cols-2"><ProviderRow name="Comic Vine" configured={comicVineConfigured} note="Non-commercial API terms · attribution required" /><ProviderRow name="Metron" configured={metronConfigured} note="Token auth · metadata CC BY-SA 4.0" /></div><p className="mt-5 text-xs leading-5 text-muted/70">Cover images remain subject to each provider and publisher’s terms. If no confident match is available, Panel uses an elegant placeholder and lets you add your own cover URL.</p></section>
  </div>;
}

function SectionHeading({ icon: Icon, title, description }: { icon: typeof Cloud; title: string; description: string }) {
  return <div className="flex items-start gap-3"><span className="mt-1 flex h-8 w-8 items-center justify-center rounded-md border border-gold/20 bg-gold/5"><Icon className="h-4 w-4 text-gold" /></span><div><h2 className="font-display text-2xl text-cream">{title}</h2><p className="mt-1 text-xs leading-5 text-muted">{description}</p></div></div>;
}
function ProviderRow({ name, configured, note }: { name: string; configured: boolean; note: string }) {
  return <div className="rounded-md border border-line bg-panel/40 p-4"><div className="flex items-center justify-between"><p className="text-sm font-medium text-cream">{name}</p><span className={cn('flex items-center gap-1 text-[10px] uppercase tracking-wider', configured ? 'text-emerald-400' : 'text-muted')} >{configured ? <Check className="h-3 w-3" /> : null}{configured ? 'Configured' : 'Not configured'}</span></div><p className="mt-2 text-[11px] leading-5 text-muted">{note}</p></div>;
}
