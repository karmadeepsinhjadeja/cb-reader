import type { Comic, DriveConnection, Favorite, ReadingProgress, Series, User } from '@prisma/client';
import { db } from '@/lib/db';
import type { ClientComic, ClientSeries, DriveStatus, LibraryData } from '@/types/library';

type ComicWithRelations = Comic & {
  series: Series | null;
  readingProgress: ReadingProgress[];
  favorites: Favorite[];
};

type SeriesWithRelations = Series & { favorites: Favorite[] };

function dateValue(value: Date | null): string | null {
  return value ? value.toISOString() : null;
}

export function toClientComic(comic: ComicWithRelations): ClientComic {
  const progress = comic.readingProgress[0];
  return {
    id: comic.id,
    slug: comic.slug,
    title: comic.title,
    fileName: comic.fileName,
    issueNumber: comic.issueNumber,
    issueSort: comic.issueSort,
    publisher: comic.publisher,
    description: comic.description,
    coverImage: comic.coverImage,
    releaseDate: dateValue(comic.releaseDate),
    isStandalone: comic.isStandalone,
    seriesId: comic.seriesId,
    seriesTitle: comic.series?.title ?? null,
    seriesSlug: comic.series?.slug ?? null,
    metadataProvider: comic.metadataProvider,
    metadataReviewRequired: comic.metadataReviewRequired,
    metadataManuallyEdited: comic.metadataManuallyEdited,
    isRemoved: comic.isRemoved,
    createdAt: comic.createdAt.toISOString(),
    favorite: comic.favorites.length > 0,
    progress: progress
      ? {
          lastReadPage: progress.lastReadPage,
          totalPages: progress.totalPages,
          progressPercentage: progress.progressPercentage,
          lastOpenedAt: dateValue(progress.lastOpenedAt),
          isCompleted: progress.isCompleted,
        }
      : null,
  };
}

function toClientSeries(series: SeriesWithRelations, issues: ClientComic[]): ClientSeries {
  const progressValues = issues.map((issue) => issue.progress?.progressPercentage ?? 0);
  const opened = issues
    .map((issue) => issue.progress?.lastOpenedAt)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);
  return {
    id: series.id,
    slug: series.slug,
    title: series.title,
    publisher: series.publisher,
    description: series.description,
    coverImage: series.coverImage,
    totalIssues: series.totalIssues,
    favorite: series.favorites.length > 0,
    isRemoved: series.isRemoved,
    createdAt: series.createdAt.toISOString(),
    progressPercentage: progressValues.length
      ? Math.round(progressValues.reduce((sum, value) => sum + value, 0) / progressValues.length)
      : 0,
    lastOpenedAt: opened ?? null,
    issues: issues.sort((a, b) => a.issueSort - b.issueSort || a.title.localeCompare(b.title)),
  };
}

export async function getLibraryData(user: User): Promise<LibraryData> {
  const [seriesRecords, comicRecords, connection] = await Promise.all([
    db.series.findMany({
      where: { userId: user.id, isRemoved: false },
      include: { favorites: { where: { userId: user.id } } },
      orderBy: { title: 'asc' },
    }),
    db.comic.findMany({
      where: { userId: user.id, isRemoved: false },
      include: {
        series: true,
        readingProgress: { where: { userId: user.id } },
        favorites: { where: { userId: user.id } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    db.driveConnection.findUnique({ where: { userId: user.id } }),
  ]);

  const comics = comicRecords.map(toClientComic);
  const series = seriesRecords.map((record) =>
    toClientSeries(record, comics.filter((comic) => comic.seriesId === record.id)),
  );
  const continueReading = comics
    .filter((comic) => comic.progress && !comic.progress.isCompleted)
    .sort((a, b) => (b.progress?.lastOpenedAt ?? '').localeCompare(a.progress?.lastOpenedAt ?? ''))
    .slice(0, 3);
  const recentlyAdded = [...comics]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 4);
  const drive: DriveStatus = {
    connected: connection?.connectionStatus === 'connected' || connection?.connectionStatus === 'demo',
    mode: connection?.connectionStatus === 'demo' ? 'demo' : connection?.connectionStatus === 'connected' ? 'google' : 'disconnected',
    rootFolderName: connection?.rootFolderName ?? null,
    lastSyncedAt: dateValue(connection?.lastSyncedAt ?? null),
    status: connection?.connectionStatus ?? 'disconnected',
  };

  return {
    user: { id: user.id, name: user.name, email: user.email, image: user.image },
    drive,
    series,
    comics,
    stats: {
      totalComics: comics.length,
      totalSeries: series.length,
      readComics: comics.filter((comic) => comic.progress?.isCompleted).length,
      favoriteComics: comics.filter((comic) => comic.favorite).length + series.filter((item) => item.favorite).length,
    },
    continueReading,
    recentlyAdded,
  };
}

export async function getSeriesBySlug(userId: string, slug: string) {
  const data = await getLibraryDataForUser(userId);
  return data.series.find((series) => series.slug === slug) ?? null;
}

async function getLibraryDataForUser(userId: string): Promise<LibraryData> {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new Error('USER_NOT_FOUND');
  return getLibraryData(user);
}

export async function getComicById(userId: string, id: string) {
  const data = await getLibraryDataForUser(userId);
  return data.comics.find((comic) => comic.id === id) ?? null;
}

export function getDriveConnectionStatus(connection: DriveConnection | null): DriveStatus {
  return {
    connected: connection?.connectionStatus === 'connected' || connection?.connectionStatus === 'demo',
    mode: connection?.connectionStatus === 'demo' ? 'demo' : connection?.connectionStatus === 'connected' ? 'google' : 'disconnected',
    rootFolderName: connection?.rootFolderName ?? null,
    lastSyncedAt: dateValue(connection?.lastSyncedAt ?? null),
    status: connection?.connectionStatus ?? 'disconnected',
  };
}
