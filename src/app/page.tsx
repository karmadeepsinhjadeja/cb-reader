import { redirect } from 'next/navigation';
import { AppShell } from '@/components/site-header';
import { LibraryHome } from '@/components/library-home';
import { getCurrentUser } from '@/lib/session';
import { getLibraryData } from '@/lib/library';

export const dynamic = 'force-dynamic';

export default async function LibraryPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const data = await getLibraryData(user);
  return <AppShell user={data.user} drive={data.drive}><LibraryHome initialData={data} /></AppShell>;
}
