import { createHash } from 'node:crypto';
import type { Comic, Series } from '@prisma/client';
import { db } from '@/lib/db';
import { isDemoMode } from '@/lib/env';
import { parseComicFilename } from '@/lib/comic-parser';
import { slugify } from '@/lib/utils';
import { discoverMetadata } from '@/lib/metadata';
import {
  getChangesSince,
  getChangesStartToken,
  listDriveChildren,
  listPdfFilesRecursive,
  type DriveFile,
} from '@/features/google-drive/service';

type ScanResult = {
  series: Array<{ folder: DriveFile; files: DriveFile[] }>;
  standalone: DriveFile[];
};

type SyncResult = {
  demo: boolean;
  discoveredComics: number;
  discoveredSeries: number;
  added: number;
  updated: number;
  removed: number;
  metadataMatches: number;
  lastSyncedAt: string;
  incremental: boolean;
};

async function scanRoot(userId: string): Promise<ScanResult> {
  const connection = await db.driveConnection.findUnique({ where: { userId } });
  if (!connection?.rootFolderId) throw new Error('Choose a Comics root folder before syncing.');
  const children = await listDriveChildren(connection.rootFolderId, userId);
  const folders = children.filter((file) => file.mimeType === 'application/vnd.google-apps.folder');
  const standalone = children.filter((file) => file.mimeType === 'application/pdf');
  const series = await Promise.all(folders.map(async (folder) => ({
    folder,
    files: await listPdfFilesRecursive(folder.id, userId),
  })));
  return { series, standalone };
}

async function uniqueComicSlug(userId: string, title: string, driveFileId: string): Promise<string> {
  const base = slugify(title);
  const conflict = await db.comic.findFirst({ where: { userId, slug: base } });
  if (!conflict || conflict.driveFileId === driveFileId) return base;
  const suffix = createHash('sha256').update(driveFileId).digest('hex').slice(0, 8);
  return `${base}-${suffix}`;
}

async function uniqueSeriesSlug(userId: string, title: string, driveFolderId: string): Promise<string> {
  const base = slugify(title);
  const conflict = await db.series.findFirst({ where: { userId, slug: base } });
  if (!conflict || conflict.driveFolderId === driveFolderId) return base;
  const suffix = createHash('sha256').update(driveFolderId).digest('hex').slice(0, 8);
  return `${base}-${suffix}`;
}

function driveDate(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function upsertSeries(userId: string, folder: DriveFile, issueCount: number) {
  const existing = await db.series.findUnique({
    where: { userId_driveFolderId: { userId, driveFolderId: folder.id } },
  });
  const slug = existing?.slug ?? await uniqueSeriesSlug(userId, folder.name, folder.id);
  const data = {
    totalIssues: issueCount,
    isRemoved: false,
    ...(existing?.metadataManuallyEdited ? {} : { title: folder.name, slug }),
  };
  if (existing) {
    await db.series.update({ where: { id: existing.id }, data });
    return db.series.findUniqueOrThrow({ where: { id: existing.id } });
  }
  return db.series.create({
    data: {
      userId,
      driveFolderId: folder.id,
      coverImage: '/covers/placeholder.svg',
      slug,
      title: folder.name,
      totalIssues: issueCount,
      isRemoved: false,
    },
  });
}

async function upsertComic(
  userId: string,
  file: DriveFile,
  series: Series | null,
  standalone: boolean,
): Promise<{ comic: Comic; created: boolean }> {
  const existing = await db.comic.findUnique({
    where: { userId_driveFileId: { userId, driveFileId: file.id } },
  });
  const parsed = parseComicFilename(file.name);
  const title = series && !standalone ? `${series.title} #${parsed.issueNumber ?? parsed.title}` : parsed.title;
  const slug = existing?.slug ?? await uniqueComicSlug(userId, title, file.id);
  const metadata = !existing?.metadataManuallyEdited ? {
    title,
    issueNumber: parsed.issueNumber,
    issueSort: parsed.issueSort,
    slug,
  } : {};
  const values = {
    fileName: file.name,
    seriesId: series?.id ?? null,
    isStandalone: standalone,
    mimeType: file.mimeType,
    fileSize: file.size,
    modifiedAt: driveDate(file.modifiedTime),
    isRemoved: false,
    ...metadata,
    ...(!existing?.coverImage ? { coverImage: '/covers/placeholder.svg' } : {}),
  };
  if (existing) {
    const comic = await db.comic.update({ where: { id: existing.id }, data: values });
    return { comic, created: false };
  }
  const comic = await db.comic.create({
    data: {
      userId,
      driveFileId: file.id,
      slug,
      title,
      issueNumber: parsed.issueNumber,
      issueSort: parsed.issueSort,
      coverImage: '/covers/placeholder.svg',
      ...values,
    },
  });
  return { comic, created: true };
}

async function enrichNewMetadata(comic: Comic): Promise<boolean> {
  if (comic.metadataManuallyEdited || (!process.env.COMICVINE_API_KEY && !process.env.METRON_API_TOKEN && !process.env.METRON_API_KEY)) {
    return false;
  }
  const match = await discoverMetadata(parseComicFilename(comic.fileName), comic.publisher);
  if (!match) return false;
  await db.comic.update({
    where: { id: comic.id },
    data: {
      title: match.title,
      issueNumber: match.issueNumber ?? comic.issueNumber,
      issueSort: comic.issueSort,
      publisher: match.publisher ?? comic.publisher,
      description: match.description ?? comic.description,
      coverImage: match.coverImage ?? comic.coverImage,
      releaseDate: match.releaseDate ?? comic.releaseDate,
      metadataProvider: match.provider,
      externalMetadataId: match.externalId,
      metadataReviewRequired: match.needsReview,
    },
  });
  if (match.seriesTitle && comic.seriesId) {
    await db.series.updateMany({
      where: { id: comic.seriesId, userId: comic.userId },
      data: { publisher: match.publisher ?? undefined },
    });
  }
  return true;
}

export async function syncLibrary(userId: string, incremental = true): Promise<SyncResult> {
  if (isDemoMode()) {
    const connection = await db.driveConnection.findUnique({ where: { userId } });
    return {
      demo: true,
      discoveredComics: 0,
      discoveredSeries: 0,
      added: 0,
      updated: 0,
      removed: 0,
      metadataMatches: 0,
      lastSyncedAt: connection?.lastSyncedAt?.toISOString() ?? new Date().toISOString(),
      incremental: false,
    };
  }

  let usedIncrementalCheck = false;
  const connection = await db.driveConnection.findUnique({ where: { userId } });
  if (incremental && connection?.changesPageToken) {
    try {
      const changes = await getChangesSince(userId, connection.changesPageToken);
      usedIncrementalCheck = true;
      if (changes.length === 0) {
        const synced = new Date();
        await db.driveConnection.update({ where: { userId }, data: { lastSyncedAt: synced, connectionStatus: 'connected' } });
        return {
          demo: false, discoveredComics: 0, discoveredSeries: 0, added: 0, updated: 0, removed: 0,
          metadataMatches: 0, lastSyncedAt: synced.toISOString(), incremental: true,
        };
      }
    } catch (error) {
      // An expired change token is recovered by a selected-root rescan.
      console.warn('Drive change token unavailable; performing a root scan.', error instanceof Error ? error.message : 'Unknown error');
    }
  }

  const scanned = await scanRoot(userId);
  const discoveredFileIds = new Set<string>();
  const discoveredFolderIds = new Set<string>();
  let added = 0;
  let updated = 0;
  let metadataMatches = 0;

  for (const item of scanned.series) {
    discoveredFolderIds.add(item.folder.id);
    for (const file of item.files) discoveredFileIds.add(file.id);
    const series = await upsertSeries(userId, item.folder, item.files.length);
    for (const file of item.files) {
      const result = await upsertComic(userId, file, series, false);
      if (result.created) added += 1;
      else updated += 1;
      if (result.created && await enrichNewMetadata(result.comic)) metadataMatches += 1;
    }
  }
  for (const file of scanned.standalone) {
    discoveredFileIds.add(file.id);
    const result = await upsertComic(userId, file, null, true);
    if (result.created) added += 1;
    else updated += 1;
    if (result.created && await enrichNewMetadata(result.comic)) metadataMatches += 1;
  }

  const removedComics = await db.comic.updateMany({
    where: discoveredFileIds.size
      ? { userId, isRemoved: false, driveFileId: { notIn: Array.from(discoveredFileIds) } }
      : { userId, isRemoved: false },
    data: { isRemoved: true },
  });
  const removedSeries = await db.series.updateMany({
    where: discoveredFolderIds.size
      ? { userId, isRemoved: false, driveFolderId: { notIn: Array.from(discoveredFolderIds) } }
      : { userId, isRemoved: false },
    data: { isRemoved: true },
  });
  const synced = new Date();
  await db.driveConnection.update({
    where: { userId },
    data: { lastSyncedAt: synced, connectionStatus: 'connected' },
  });
  if (!connection?.changesPageToken) {
    try { await getChangesStartToken(userId); }
    catch (error) { console.warn('Drive changes token could not be initialized; the next sync will retry.', error instanceof Error ? error.message : 'Unknown error'); }
  }

  return {
    demo: false,
    discoveredComics: discoveredFileIds.size,
    discoveredSeries: discoveredFolderIds.size,
    added,
    updated,
    removed: removedComics.count + removedSeries.count,
    metadataMatches,
    lastSyncedAt: synced.toISOString(),
    incremental: usedIncrementalCheck,
  };
}
