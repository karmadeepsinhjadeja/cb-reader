import { notFound, redirect } from 'next/navigation';
import { AppShell } from '@/components/site-header';
import { ComicDetail } from '@/components/comic-detail';
import { getCurrentUser } from '@/lib/session';
import { getLibraryData } from '@/lib/library';

export const dynamic = 'force-dynamic';

export default async function ComicPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const data = await getLibraryData(user);
  const comic = data.comics.find((item) => item.id === params.id);
  if (!comic) notFound();
  return <AppShell user={data.user} drive={data.drive}><ComicDetail comic={comic} /></AppShell>;
}
