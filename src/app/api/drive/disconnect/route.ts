import { NextResponse } from 'next/server';
import { apiUser, serverError } from '@/lib/api';
import { db } from '@/lib/db';

export async function POST() {
  const { user, response } = await apiUser();
  if (response) return response;
  try {
    await db.driveConnection.update({
      where: { userId: user!.id },
      data: { connectionStatus: 'disconnected', rootFolderId: null, rootFolderName: null, refreshTokenEncrypted: null, accessTokenEncrypted: null, tokenExpiresAt: null, changesStartPageToken: null, changesPageToken: null },
    });
    return NextResponse.json({ ok: true });
  } catch (error) { return serverError(error, 'Unable to disconnect Google Drive.'); }
}
