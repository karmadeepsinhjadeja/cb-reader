import { redirect } from 'next/navigation';
import { AppShell } from '@/components/site-header';
import { SettingsView } from '@/components/settings-view';
import { getCurrentUser } from '@/lib/session';
import { getLibraryData } from '@/lib/library';
import { hasGoogleConfig } from '@/lib/env';

export const dynamic = 'force-dynamic';
export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const data = await getLibraryData(user);
  return <AppShell user={data.user} drive={data.drive}><SettingsView data={data} googleConfigured={hasGoogleConfig()} comicVineConfigured={Boolean(process.env.COMICVINE_API_KEY)} metronConfigured={Boolean(process.env.METRON_API_TOKEN || process.env.METRON_API_KEY)} /></AppShell>;
}
