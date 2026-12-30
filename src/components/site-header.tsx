'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { signOut } from 'next-auth/react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, Check, ChevronDown, Heart, History, Library, LogOut, Menu, RefreshCw, Search, Settings, X } from 'lucide-react';
import type { ClientUser, DriveStatus } from '@/types/library';
import { cn, initials } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const navItems = [
  { href: '/', label: 'Library', icon: Library },
  { href: '/favorites', label: 'Favorites', icon: Heart },
  { href: '/history', label: 'History', icon: History },
];

export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-3" aria-label="Panel library home">
      <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-[4px] border border-gold/60 bg-gold/10">
        <span className="absolute left-1.5 top-1.5 h-4 w-2.5 border border-gold/80" />
        <span className="absolute bottom-1.5 right-1.5 h-4 w-2.5 bg-gold/80" />
      </span>
      <span className="font-display text-[25px] tracking-[-.04em] text-cream">panel<span className="text-gold">.</span></span>
    </Link>
  );
}

export function SiteHeader({ user, drive }: { user: ClientUser; drive: DriveStatus }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function sync() {
    setSyncing(true);
    setNotice(null);
    try {
      const response = await fetch('/api/drive/sync', { method: 'POST' });
      const result = await response.json() as { error?: string; demo?: boolean; discoveredComics?: number };
      if (!response.ok) throw new Error(result.error ?? 'Synchronization failed.');
      setNotice(result.demo ? 'Demo library is up to date. Connect Drive in Settings for your own files.' : `Library synced · ${result.discoveredComics ?? 0} comics discovered.`);
      await queryClient.invalidateQueries({ queryKey: ['library'] });
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Synchronization failed.');
    } finally {
      setSyncing(false);
      window.setTimeout(() => setNotice(null), 5000);
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line/80 bg-ink/95 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center gap-8 px-5 sm:px-8 lg:px-10">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {navItems.map((item) => {
              const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link key={item.href} href={item.href} className={cn('rounded-md px-3 py-2 text-[13px] font-medium transition-colors', active ? 'bg-white/[.06] text-cream' : 'text-muted hover:text-cream')}>
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <Link href="/search" className="hidden h-9 items-center gap-2 rounded-md border border-line px-3 text-xs text-muted transition-colors hover:border-gold/40 hover:text-cream sm:flex">
              <Search className="h-3.5 w-3.5" />
              <span>Search collection</span>
              <kbd className="ml-2 rounded border border-line px-1.5 py-0.5 text-[10px] text-muted/70">/</kbd>
            </Link>
            <Link href="/search" className="flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-white/5 hover:text-cream sm:hidden" aria-label="Search collection"><Search className="h-4 w-4" /></Link>
            <Button variant="ghost" size="icon" onClick={sync} disabled={syncing} title="Synchronize library" aria-label="Synchronize library">
              <RefreshCw className={cn('h-4 w-4', syncing && 'animate-spin')} />
            </Button>
            <div className="hidden items-center gap-2 border-l border-line pl-3 lg:flex" title={drive.mode === 'demo' ? 'Local demo library' : drive.rootFolderName ?? 'Google Drive'}>
              <span className={cn('h-1.5 w-1.5 rounded-full', drive.connected ? 'bg-emerald-400' : 'bg-gold')} />
              <span className="max-w-28 truncate text-[11px] text-muted">{drive.mode === 'demo' ? 'Demo library' : drive.connected ? 'Drive connected' : 'Drive offline'}</span>
            </div>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button className="flex items-center gap-2 rounded-md p-1 text-left transition-colors hover:bg-white/5" aria-label="Open profile menu">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/40 bg-gold/10 text-[11px] font-semibold text-gold">{user.image ? <img src={user.image} alt="" className="h-full w-full rounded-full object-cover" /> : initials(user.name)}</span>
                  <ChevronDown className="hidden h-3 w-3 text-muted sm:block" />
                </button>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content align="end" sideOffset={10} className="z-50 min-w-52 rounded-md border border-line bg-panel p-1.5 shadow-2xl">
                  <div className="border-b border-line px-3 py-2.5">
                    <p className="truncate text-sm font-medium text-cream">{user.name ?? 'Comic reader'}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">{user.email}</p>
                  </div>
                  <DropdownMenu.Item asChild><Link href="/settings" className="flex cursor-pointer items-center gap-2 rounded px-3 py-2 text-sm text-muted outline-none hover:bg-white/5 hover:text-cream"><Settings className="h-4 w-4" /> Settings</Link></DropdownMenu.Item>
                  {drive.mode !== 'demo' && <DropdownMenu.Item onSelect={() => signOut({ callbackUrl: '/login' })} className="flex cursor-pointer items-center gap-2 rounded px-3 py-2 text-sm text-muted outline-none hover:bg-white/5 hover:text-cream"><LogOut className="h-4 w-4" /> Sign out</DropdownMenu.Item>}
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
            <button className="flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-white/5 hover:text-cream md:hidden" onClick={() => setMobileOpen((open) => !open)} aria-label="Toggle navigation">{mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          </div>
        </div>
        {mobileOpen && (
          <nav className="border-t border-line bg-panel px-5 py-3 md:hidden" aria-label="Mobile navigation">
            {navItems.map((item) => <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-md px-3 py-3 text-sm text-muted hover:bg-white/5 hover:text-cream"><item.icon className="h-4 w-4" />{item.label}</Link>)}
            <Link href="/settings" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-md px-3 py-3 text-sm text-muted hover:bg-white/5 hover:text-cream"><Settings className="h-4 w-4" />Settings</Link>
          </nav>
        )}
      </header>
      {notice && <div role="status" className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-md border border-gold/30 bg-panel px-4 py-3 text-sm text-cream shadow-2xl"><Check className="h-4 w-4 text-gold" />{notice}</div>}
    </>
  );
}

export function AppShell({ user, drive, children }: { user: ClientUser; drive: DriveStatus; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-ink">
      <SiteHeader user={user} drive={drive} />
      <main>{children}</main>
      <footer className="mx-auto flex max-w-[1440px] items-center justify-between border-t border-line/60 px-5 py-7 text-[11px] uppercase tracking-[.16em] text-muted/60 sm:px-8 lg:px-10">
        <span className="flex items-center gap-2"><BookOpen className="h-3.5 w-3.5" /> Your private comic room</span>
        <span>Panel · Read slowly</span>
      </footer>
    </div>
  );
}
