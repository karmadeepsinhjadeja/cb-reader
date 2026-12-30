import { OAuth2Client } from 'google-auth-library';
import { z } from 'zod';
import type { DriveConnection } from '@prisma/client';
import { db } from '@/lib/db';
import { decryptToken, encryptToken } from '@/lib/tokens';

export type DriveFile = {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime: string | null;
  size: number | null;
};

const folderMimeType = 'application/vnd.google-apps.folder';
const pdfMimeType = 'application/pdf';
const driveBaseUrl = 'https://www.googleapis.com/drive/v3';

const driveFileSchema = z.object({
  id: z.string().nullish(),
  name: z.string().nullish(),
  mimeType: z.string().nullish(),
  modifiedTime: z.string().nullish(),
  size: z.union([z.string(), z.number()]).nullish(),
  trashed: z.boolean().nullish(),
}).passthrough();
const driveListSchema = z.object({
  files: z.array(driveFileSchema).nullish(),
  nextPageToken: z.string().nullish(),
}).passthrough();
const driveChangesSchema = z.object({
  changes: z.array(z.object({ fileId: z.string().nullish(), removed: z.boolean().nullish() }).passthrough()).nullish(),
  nextPageToken: z.string().nullish(),
  newStartPageToken: z.string().nullish(),
}).passthrough();
const startTokenSchema = z.object({ startPageToken: z.string().nullish() }).passthrough();
type DriveApiFile = z.infer<typeof driveFileSchema>;

export class DriveApiError extends Error {
  status: number;
  constructor(status: number) {
    super(`Google Drive request failed with status ${status}.`);
    this.status = status;
  }
}

function driveQueryValue(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function toDriveFile(file: DriveApiFile): DriveFile | null {
  if (!file.id || !file.name) return null;
  const size = file.size === null || file.size === undefined ? null : Number(file.size);
  return {
    id: file.id,
    name: file.name,
    mimeType: file.mimeType ?? 'application/octet-stream',
    modifiedTime: file.modifiedTime ?? null,
    size: size !== null && Number.isFinite(size) ? size : null,
  };
}

async function oauthForConnection(connection: DriveConnection): Promise<OAuth2Client> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error('Google OAuth is not configured.');
  const oauth = new OAuth2Client(clientId, clientSecret);
  const refreshToken = connection.refreshTokenEncrypted ? decryptToken(connection.refreshTokenEncrypted) : undefined;
  oauth.setCredentials({
    access_token: connection.accessTokenEncrypted ? decryptToken(connection.accessTokenEncrypted) : undefined,
    refresh_token: refreshToken,
  });
  const expired = !connection.tokenExpiresAt || connection.tokenExpiresAt.getTime() < Date.now() + 60_000;
  if (expired && refreshToken) {
    const { credentials } = await oauth.refreshAccessToken();
    await db.driveConnection.update({
      where: { id: connection.id },
      data: {
        accessTokenEncrypted: credentials.access_token ? encryptToken(credentials.access_token) : connection.accessTokenEncrypted,
        tokenExpiresAt: credentials.expiry_date ? new Date(credentials.expiry_date) : connection.tokenExpiresAt,
      },
    });
    oauth.setCredentials({ ...credentials, refresh_token: credentials.refresh_token ?? refreshToken });
  }
  return oauth;
}

export async function getDriveService(userId: string, requireRoot = true) {
  const connection = await db.driveConnection.findUnique({ where: { userId } });
  if (!connection || connection.connectionStatus !== 'connected') {
    throw new Error('Connect Google Drive before syncing your library.');
  }
  if (requireRoot && !connection.rootFolderId) throw new Error('Choose a Comics root folder in Settings first.');
  const oauth = await oauthForConnection(connection);
  return { connection, oauth };
}

async function driveFetch(userId: string, path: string, requireRoot = true): Promise<Response> {
  const { oauth } = await getDriveService(userId, requireRoot);
  const authorization = await oauth.getRequestHeaders();
  const response = await fetch(`${driveBaseUrl}${path}`, {
    headers: { ...authorization, Accept: path.includes('alt=media') ? 'application/pdf' : 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new DriveApiError(response.status);
  return response;
}

export async function listDriveChildren(folderId: string, userId: string): Promise<DriveFile[]> {
  const files: DriveFile[] = [];
  let pageToken: string | undefined;
  do {
    const query = new URLSearchParams({
      q: `'${driveQueryValue(folderId)}' in parents and trashed = false`,
      fields: 'nextPageToken, files(id,name,mimeType,modifiedTime,size,trashed)',
      pageSize: '1000',
      supportsAllDrives: 'true',
      includeItemsFromAllDrives: 'true',
    });
    if (pageToken) query.set('pageToken', pageToken);
    const response = await driveFetch(userId, `/files?${query.toString()}`);
    const data = driveListSchema.parse(await response.json());
    for (const file of data.files ?? []) {
      const mapped = toDriveFile(file);
      if (mapped) files.push(mapped);
    }
    pageToken = data.nextPageToken ?? undefined;
  } while (pageToken);
  return files;
}

export async function listDriveRootFolders(userId: string): Promise<Array<{ id: string; name: string }>> {
  const query = new URLSearchParams({
    q: `mimeType = '${folderMimeType}' and trashed = false`,
    fields: 'files(id,name)',
    pageSize: '100',
    orderBy: 'name',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });
  const response = await driveFetch(userId, `/files?${query.toString()}`, false);
  const data = driveListSchema.parse(await response.json());
  return (data.files ?? []).flatMap((file) => file.id && file.name ? [{ id: file.id, name: file.name }] : []);
}

export async function listPdfFilesRecursive(folderId: string, userId: string): Promise<DriveFile[]> {
  const children = await listDriveChildren(folderId, userId);
  const pdfs = children.filter((file) => file.mimeType === pdfMimeType);
  const folders = children.filter((file) => file.mimeType === folderMimeType);
  const nested = await Promise.all(folders.map((folder) => listPdfFilesRecursive(folder.id, userId)));
  return [...pdfs, ...nested.flat()];
}

export async function getDrivePdfStream(fileId: string, userId: string): Promise<ReadableStream> {
  const query = new URLSearchParams({ alt: 'media', supportsAllDrives: 'true' });
  const response = await driveFetch(userId, `/files/${encodeURIComponent(fileId)}?${query.toString()}`);
  if (!response.body) throw new Error('Google Drive returned an empty PDF stream.');
  return response.body;
}

export async function getDriveFileMetadata(fileId: string, userId: string): Promise<DriveFile | null> {
  const query = new URLSearchParams({ fields: 'id,name,mimeType,modifiedTime,size,trashed', supportsAllDrives: 'true' });
  const response = await driveFetch(userId, `/files/${encodeURIComponent(fileId)}?${query.toString()}`);
  const file = driveFileSchema.parse(await response.json());
  if (file.trashed) return null;
  return toDriveFile(file);
}

export async function getChangesSince(userId: string, pageToken: string) {
  const changes: Array<{ fileId: string | null; removed: boolean }> = [];
  let nextPageToken: string | undefined = pageToken;
  do {
    const query = new URLSearchParams({
      pageToken: nextPageToken,
      fields: 'nextPageToken,newStartPageToken,changes(fileId,removed)',
      pageSize: '1000',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true',
    });
    const response = await driveFetch(userId, `/changes?${query.toString()}`);
    const data = driveChangesSchema.parse(await response.json());
    for (const change of data.changes ?? []) changes.push({ fileId: change.fileId ?? null, removed: Boolean(change.removed) });
    nextPageToken = data.nextPageToken ?? undefined;
    if (!nextPageToken && data.newStartPageToken) {
      await db.driveConnection.update({ where: { userId }, data: { changesPageToken: data.newStartPageToken } });
    }
  } while (nextPageToken);
  return changes;
}

export async function getChangesStartToken(userId: string): Promise<string> {
  const query = new URLSearchParams({ supportsAllDrives: 'true' });
  const response = await driveFetch(userId, `/changes/startPageToken?${query.toString()}`);
  const data = startTokenSchema.parse(await response.json());
  const token = data.startPageToken;
  if (!token) throw new Error('Google Drive did not return a changes page token.');
  await db.driveConnection.update({ where: { userId }, data: { changesStartPageToken: token, changesPageToken: token } });
  return token;
}
