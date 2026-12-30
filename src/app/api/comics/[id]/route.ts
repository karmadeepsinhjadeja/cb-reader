import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiUser, serverError } from '@/lib/api';
import { db } from '@/lib/db';
import { numericIssue } from '@/lib/comic-parser';

const updateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  publisher: z.string().trim().max(200).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  issueNumber: z.string().trim().max(30).nullable().optional(),
  releaseDate: z.string().date().nullable().optional(),
  coverImage: z.string().trim().max(2000).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, { message: 'No metadata values supplied.' });

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const { user, response } = await apiUser();
  if (response) return response;
  const comic = await db.comic.findFirst({ where: { id: params.id, userId: user!.id, isRemoved: false }, include: { series: true } });
  if (!comic) return NextResponse.json({ error: 'Comic not found.' }, { status: 404 });
  return NextResponse.json({ comic });
}

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const { user, response } = await apiUser();
  if (response) return response;
  try {
    const comic = await db.comic.findFirst({ where: { id: params.id, userId: user!.id, isRemoved: false } });
    if (!comic) return NextResponse.json({ error: 'Comic not found.' }, { status: 404 });
    const input = updateSchema.parse(await request.json());
    if (input.coverImage) {
      if (!input.coverImage.startsWith('/') && !input.coverImage.startsWith('https://')) throw new Error('Cover images must use an https URL or a local /path.');
    }
    const updated = await db.comic.update({
      where: { id: comic.id },
      data: {
        ...input,
        issueSort: input.issueNumber !== undefined ? numericIssue(input.issueNumber) ?? 0 : undefined,
        releaseDate: input.releaseDate !== undefined ? input.releaseDate ? new Date(`${input.releaseDate}T00:00:00.000Z`) : null : undefined,
        metadataManuallyEdited: true,
        metadataReviewRequired: false,
      },
    });
    return NextResponse.json({ comic: updated });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid metadata.' }, { status: 400 });
    return serverError(error, error instanceof Error ? error.message : 'Unable to save metadata.');
  }
}
