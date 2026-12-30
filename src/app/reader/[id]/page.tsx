import { notFound, redirect } from 'next/navigation';
import { ReaderExperience } from '@/components/reader-experience';
import { getCurrentUser } from '@/lib/session';
import { getLibraryData } from '@/lib/library';

export const dynamic = 'force-dynamic';

export default async function ReaderPage({ params }: { params: { id: string } }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const data = await getLibraryData(user);
  const comic = data.comics.find((item) => item.id === params.id);
  if (!comic) notFound();
  const siblings = comic.seriesId
    ? data.series.find((series) => series.id === comic.seriesId)?.issues ?? []
    : data.comics.filter((item) => item.isStandalone).sort((a, b) => a.title.localeCompare(b.title));
  const index = siblings.findIndex((item) => item.id === comic.id);
  const previousComic = index > 0 ? siblings[index - 1] : null;
  const nextComic = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : null;
  return <ReaderExperience comic={comic} previous={previousComic ? { id: previousComic.id, title: previousComic.title } : null} next={nextComic ? { id: nextComic.id, title: nextComic.title } : null} />;
}
