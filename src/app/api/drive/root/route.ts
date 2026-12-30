import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiError, apiUser, serverError } from '@/lib/api';
import { allowRequest } from '@/lib/rate-limit';
import { db } from '@/lib/db';
import { isDemoMode } from '@/lib/env';
import { listDriveRootFolders } from '@/features/google-drive/service';

const selectSchema = z.object({ rootFolderId: z.string().min(1), rootFolderName: z.string().min(1).max(200) });

export async function GET() {
  const { user, response } = await apiUser();
  if (response) return response;
  if (!allowRequest(`drive-root:${user!.id}`, 30)) return apiError('Too many Drive folder requests. Please try again shortly.', 429);
  try {
    if (isDemoMode()) return NextResponse.json({ demo: true, folders: [] });
    const folders = await listDriveRootFolders(user!.id);
    return NextResponse.json({ folders });
  } catch (error) { return serverError(error, 'Unable to list Google Drive folders.'); }
}

export async function POST(request: Request) {
  const { user, response } = await apiUser();
  if (response) return response;
  if (!allowRequest(`drive-root-write:${user!.id}`, 10)) return apiError('Too many folder selection requests. Please try again shortly.', 429);
  try {
    if (isDemoMode()) return NextResponse.json({ error: 'Demo mode uses a local library. Configure Google OAuth to select a Drive folder.' }, { status: 400 });
    const input = selectSchema.parse(await request.json());
    const folders = await listDriveRootFolders(user!.id);
    if (!folders.some((folder) => folder.id === input.rootFolderId)) return NextResponse.json({ error: 'That folder is not available to this Google account.' }, { status: 400 });
    await db.driveConnection.update({
      where: { userId: user!.id },
      data: { rootFolderId: input.rootFolderId, rootFolderName: input.rootFolderName, connectionStatus: 'connected', changesStartPageToken: null, changesPageToken: null },
    });
    return NextResponse.json({ ok: true, rootFolderName: input.rootFolderName });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Invalid folder selection.' }, { status: 400 });
    return serverError(error, 'Unable to select this Drive folder.');
  }
}
