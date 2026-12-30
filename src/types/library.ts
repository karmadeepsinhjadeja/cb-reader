export type ClientUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
};

export type ClientProgress = {
  lastReadPage: number;
  totalPages: number;
  progressPercentage: number;
  lastOpenedAt: string | null;
  isCompleted: boolean;
};

export type ClientComic = {
  id: string;
  slug: string;
  title: string;
  fileName: string;
  issueNumber: string | null;
  issueSort: number;
  publisher: string | null;
  description: string | null;
  coverImage: string | null;
  releaseDate: string | null;
  isStandalone: boolean;
  seriesId: string | null;
  seriesTitle: string | null;
  seriesSlug: string | null;
  metadataProvider: string | null;
  metadataReviewRequired: boolean;
  metadataManuallyEdited: boolean;
  isRemoved: boolean;
  createdAt: string;
  favorite: boolean;
  progress: ClientProgress | null;
};

export type ClientSeries = {
  id: string;
  slug: string;
  title: string;
  publisher: string | null;
  description: string | null;
  coverImage: string | null;
  totalIssues: number;
  favorite: boolean;
  isRemoved: boolean;
  createdAt: string;
  progressPercentage: number;
  lastOpenedAt: string | null;
  issues: ClientComic[];
};

export type DriveStatus = {
  connected: boolean;
  mode: 'demo' | 'google' | 'disconnected';
  rootFolderName: string | null;
  lastSyncedAt: string | null;
  status: string;
};

export type LibraryData = {
  user: ClientUser;
  drive: DriveStatus;
  series: ClientSeries[];
  comics: ClientComic[];
  stats: {
    totalComics: number;
    totalSeries: number;
    readComics: number;
    favoriteComics: number;
  };
  continueReading: ClientComic[];
  recentlyAdded: ClientComic[];
};
