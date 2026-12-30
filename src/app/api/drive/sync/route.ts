import { NextResponse } from 'next/server';
import { apiError, apiUser, serverError } from '@/lib/api';
import { allowRequest } from '@/lib/rate-limit';
import { syncLibrary } from '@/features/library/sync';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export async function POST() {
  const { user, response } = await apiUser();
  if (response) return response;
  if (!allowRequest(`sync:${user!.id}`, 10)) return apiError('Too many synchronization requests. Please wait a minute and try again.', 429);
  try {
    const result = await syncLibrary(user!.id);
    return NextResponse.json(result);
  } catch (error) {
    return serverError(error, error instanceof Error ? error.message : 'Library synchronization failed.');
  }
}

export async function GET() {
  const { user, response } = await apiUser();
  if (response) return response;
  try {
    const connection = await db.driveConnection.findUnique({ where: { userId: user!.id } });
    return NextResponse.json({ connectionStatus: connection?.connectionStatus ?? 'disconnected', rootFolderName: connection?.rootFolderName, lastSyncedAt: connection?.lastSyncedAt });
  } catch (error) { return serverError(error, 'Unable to read Drive connection status.'); }
}
