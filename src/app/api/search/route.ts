import { NextResponse } from 'next/server';
import { apiError, apiUser, serverError } from '@/lib/api';
import { allowRequest } from '@/lib/rate-limit';
import { getLibraryData } from '@/lib/library';

export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const { user, response } = await apiUser();
  if (response) return response;
  if (!allowRequest(`search:${user!.id}`, 120)) return apiError('Search is temporarily rate limited. Please try again in a minute.', 429);
  try {
    const query = new URL(request.url).searchParams.get('q')?.trim().toLowerCase() ?? '';
    const data = await getLibraryData(user!);
    if (!query) return NextResponse.json({ query, series: [], comics: [] });
    const matches = (values: Array<string | null | undefined>) => values.some((value) => value?.toLowerCase().includes(query));
    return NextResponse.json({
      query,
      series: data.series.filter((series) => matches([series.title, series.publisher, series.description])),
      comics: data.comics.filter((comic) => matches([comic.title, comic.fileName, comic.issueNumber, comic.publisher, comic.description, comic.seriesTitle])),
    });
  } catch (error) { return serverError(error, 'Search is unavailable right now.'); }
}
