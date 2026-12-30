import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiUser, serverError } from '@/lib/api';
import { db } from '@/lib/db';

const seriesUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  publisher: z.string().trim().max(200).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  coverImage: z.string().trim().max(2000).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, { message: 'No series metadata supplied.' });

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const { user, response } = await apiUser();
  if (response) return response;
  try {
    const series = await db.series.findFirst({ where: { id: params.id, userId: user!.id, isRemoved: false } });
    if (!series) return NextResponse.json({ error: 'Series not found.' }, { status: 404 });
    const input = seriesUpdateSchema.parse(await request.json());
    if (input.coverImage && !input.coverImage.startsWith('/') && !input.coverImage.startsWith('https://')) {
      return NextResponse.json({ error: 'Cover images must use an https URL or a local /path.' }, { status: 400 });
    }
    const updated = await db.series.update({ where: { id: series.id }, data: { ...input, metadataManuallyEdited: true } });
    return NextResponse.json({ series: updated });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid series metadata.' }, { status: 400 });
    return serverError(error, 'Unable to save series metadata.');
  }
}
