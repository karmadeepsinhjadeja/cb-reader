import { redirect } from 'next/navigation';
import { AppShell } from '@/components/site-header';
import { SearchView } from '@/components/search-view';
import { getCurrentUser } from '@/lib/session';
import { getLibraryData } from '@/lib/library';

export const dynamic = 'force-dynamic';
export default async function SearchPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const data = await getLibraryData(user);
  return <AppShell user={data.user} drive={data.drive}><SearchView data={data} /></AppShell>;
}
