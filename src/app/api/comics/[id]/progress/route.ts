import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiUser, serverError } from '@/lib/api';
import { db } from '@/lib/db';

const progressSchema = z.object({
  lastReadPage: z.number().int().min(1).optional(),
  totalPages: z.number().int().min(0).optional(),
  isCompleted: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, { message: 'No progress values supplied.' });

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const { user, response } = await apiUser();
  if (response) return response;
  const comic = await db.comic.findFirst({ where: { id: params.id, userId: user!.id, isRemoved: false } });
  if (!comic) return NextResponse.json({ error: 'Comic not found.' }, { status: 404 });
  const progress = await db.readingProgress.findUnique({ where: { userId_comicId: { userId: user!.id, comicId: comic.id } } });
  return NextResponse.json({ progress });
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const { user, response } = await apiUser();
  if (response) return response;
  try {
    const comic = await db.comic.findFirst({ where: { id: params.id, userId: user!.id, isRemoved: false } });
    if (!comic) return NextResponse.json({ error: 'Comic not found or no longer available.' }, { status: 404 });
    const input = progressSchema.parse(await request.json());
    const existing = await db.readingProgress.findUnique({ where: { userId_comicId: { userId: user!.id, comicId: comic.id } } });
    const totalPages = input.totalPages ?? existing?.totalPages ?? 0;
    const lastReadPage = input.lastReadPage ?? existing?.lastReadPage ?? 1;
    const isCompleted = input.isCompleted ?? (totalPages > 0 && lastReadPage >= totalPages);
    const progressPercentage = isCompleted ? 100 : totalPages > 0 ? Math.min(99, Math.round((lastReadPage / totalPages) * 100)) : existing?.progressPercentage ?? 0;
    const progress = await db.readingProgress.upsert({
      where: { userId_comicId: { userId: user!.id, comicId: comic.id } },
      create: { userId: user!.id, comicId: comic.id, lastReadPage, totalPages, progressPercentage, isCompleted, lastOpenedAt: new Date() },
      update: { lastReadPage, totalPages, progressPercentage, isCompleted, lastOpenedAt: new Date() },
    });
    return NextResponse.json({ progress });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid progress request.' }, { status: 400 });
    return serverError(error, 'Unable to save reading progress.');
  }
}
