import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { apiUser, serverError } from '@/lib/api';
import { db } from '@/lib/db';
import { isDemoMode } from '@/lib/env';
import { DriveApiError, getDrivePdfStream } from '@/features/google-drive/service';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: { id: string } }) {
  const { user, response } = await apiUser();
  if (response) return response;
  try {
    // Always derive the file ID from an authorized, user-owned record.
    const comic = await db.comic.findFirst({ where: { id: params.id, userId: user!.id, isRemoved: false } });
    if (!comic) return NextResponse.json({ error: 'This comic is unavailable or has been removed from Drive.' }, { status: 404 });
    const headers = {
      'Content-Type': 'application/pdf',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    };
    if (isDemoMode() && comic.driveFileId.startsWith('demo-')) {
      const demoDirectory = path.join(process.cwd(), 'public', 'demo');
      const demoAssetName = comic.driveFileId.replace(/^demo-/, '');
      const requested = path.resolve(demoDirectory, `${path.basename(demoAssetName)}.pdf`);
      let filePath = requested;
      try {
        await readFile(requested);
      } catch {
        filePath = path.join(demoDirectory, 'demo-comic.pdf');
      }
      const file = await readFile(filePath);
      return new NextResponse(new Uint8Array(file), { headers });
    }
    const stream = await getDrivePdfStream(comic.driveFileId, user!.id);
    return new NextResponse(stream, { headers });
  } catch (error) {
    if (error instanceof DriveApiError && (error.status === 404 || error.status === 410)) {
      return NextResponse.json({ error: 'This PDF is no longer available in Google Drive. Synchronize your library.' }, { status: 404 });
    }
    return serverError(error, 'Unable to open this PDF from Google Drive.');
  }
}
