import { NextResponse } from 'next/server';
import { apiError, apiUser, serverError } from '@/lib/api';
import { allowRequest } from '@/lib/rate-limit';
import { db } from '@/lib/db';
import { parseComicFilename } from '@/lib/comic-parser';
import { discoverMetadata } from '@/lib/metadata';

export async function POST(_request: Request, { params }: { params: { id: string } }) {
  const { user, response } = await apiUser();
  if (response) return response;
  if (!allowRequest(`metadata:${user!.id}`, 10)) return apiError('Metadata request limit reached. Please wait a minute.', 429);
  try {
    const comic = await db.comic.findFirst({ where: { id: params.id, userId: user!.id, isRemoved: false } });
    if (!comic) return NextResponse.json({ error: 'Comic not found.' }, { status: 404 });
    if (comic.metadataManuallyEdited) return NextResponse.json({ error: 'Your manual metadata is preserved. Edit it directly instead of replacing it.' }, { status: 409 });
    if (!process.env.COMICVINE_API_KEY && !process.env.METRON_API_TOKEN && !process.env.METRON_API_KEY) {
      return NextResponse.json({ error: 'No metadata provider is configured. Add Comic Vine or Metron credentials in the server environment, or edit the cover manually.' }, { status: 503 });
    }
    const match = await discoverMetadata(parseComicFilename(comic.fileName), comic.publisher);
    if (!match) return NextResponse.json({ error: 'No confident metadata match was found. You can correct the details manually.' }, { status: 404 });
    const updated = await db.comic.update({
      where: { id: comic.id },
      data: {
        title: match.title,
        issueNumber: match.issueNumber ?? comic.issueNumber,
        publisher: match.publisher ?? comic.publisher,
        description: match.description ?? comic.description,
        coverImage: match.coverImage ?? comic.coverImage,
        releaseDate: match.releaseDate ?? comic.releaseDate,
        metadataProvider: match.provider,
        externalMetadataId: match.externalId,
        metadataReviewRequired: match.needsReview,
      },
    });
    return NextResponse.json({ comic: updated, needsReview: match.needsReview, attribution: match.provider });
  } catch (error) {
    return serverError(error, 'Metadata discovery is unavailable right now.');
  }
}
