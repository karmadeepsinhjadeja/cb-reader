import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/session';

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function apiUser() {
  const user = await getCurrentUser();
  if (!user) return { user: null, response: apiError('Please sign in to access your library.', 401) };
  return { user, response: null };
}

export function serverError(error: unknown, fallback = 'Something went wrong. Please try again.') {
  const message = error instanceof Error ? error.message : fallback;
  if (message === 'UNAUTHORIZED') return apiError('Please sign in to access your library.', 401);
  console.error(message);
  return apiError(fallback, 500);
}
