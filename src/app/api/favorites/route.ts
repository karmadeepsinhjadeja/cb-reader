import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiUser, serverError } from '@/lib/api';
import { db } from '@/lib/db';

const favoriteSchema = z.object({
  comicId: z.string().min(1).optional(),
  seriesId: z.string().min(1).optional(),
}).refine((value) => Boolean(value.comicId) !== Boolean(value.seriesId), { message: 'Choose exactly one comic or series.' });

export async function POST(request: Request) {
  const { user, response } = await apiUser();
  if (response) return response;
  try {
    const input = favoriteSchema.parse(await request.json());
    if (input.comicId) {
      const comic = await db.comic.findFirst({ where: { id: input.comicId, userId: user!.id, isRemoved: false } });
      if (!comic) return NextResponse.json({ error: 'Comic not found.' }, { status: 404 });
      const existing = await db.favorite.findFirst({ where: { userId: user!.id, comicId: comic.id } });
      if (existing) await db.favorite.delete({ where: { id: existing.id } });
      else await db.favorite.create({ data: { userId: user!.id, comicId: comic.id } });
      return NextResponse.json({ favorite: !existing });
    }
    const series = await db.series.findFirst({ where: { id: input.seriesId!, userId: user!.id, isRemoved: false } });
    if (!series) return NextResponse.json({ error: 'Series not found.' }, { status: 404 });
    const existing = await db.favorite.findFirst({ where: { userId: user!.id, seriesId: series.id } });
    if (existing) await db.favorite.delete({ where: { id: existing.id } });
    else await db.favorite.create({ data: { userId: user!.id, seriesId: series.id } });
    return NextResponse.json({ favorite: !existing });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: error.issues[0]?.message ?? 'Invalid favorite request.' }, { status: 400 });
    return serverError(error, 'Unable to update favorites.');
  }
}
