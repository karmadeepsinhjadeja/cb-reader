import { NextResponse } from 'next/server';
import { apiUser, serverError } from '@/lib/api';
import { getLibraryData } from '@/lib/library';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { user, response } = await apiUser();
  if (response) return response;
  try {
    return NextResponse.json(await getLibraryData(user!));
  } catch (error) {
    return serverError(error, 'Unable to load your library.');
  }
}
