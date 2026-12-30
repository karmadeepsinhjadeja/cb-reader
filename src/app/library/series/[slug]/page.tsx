import { notFound, redirect } from 'next/navigation';
import { AppShell } from '@/components/site-header';
import { SeriesDetail } from '@/components/series-detail';
import { getCurrentUser } from '@/lib/session';
import { getLibraryData } from '@/lib/library';

export const dynamic = 'force-dynamic';

export default async function SeriesPage({ params }: { params: { slug: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const data = await getLibraryData(user);
  const series = data.series.find((item) => item.slug === params.slug);
  if (!series) notFound();
  return <AppShell user={data.user} drive={data.drive}><SeriesDetail series={series} /></AppShell>;
}
