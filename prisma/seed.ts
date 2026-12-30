import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const seriesSeed = [
  { id: 'series-secret-wars', slug: 'secret-wars', title: 'Secret Wars', publisher: 'Marvel Comics', description: 'A universe divided, and a team assembled to put it back together.', count: 11, folder: 'demo-folder-secret-wars' },
  { id: 'series-batman', slug: 'batman', title: 'Batman', publisher: 'DC Comics', description: 'The Dark Knight returns to the city that never sleeps.', count: 3, folder: 'demo-folder-batman' },
  { id: 'series-spider-man', slug: 'spider-man', title: 'Spider-Man', publisher: 'Marvel Comics', description: 'With great power comes great responsibility.', count: 2, folder: 'demo-folder-spider-man' },
] as const;

const issueCounts: Record<string, number> = {
  'secret-wars': 11,
  batman: 3,
  'spider-man': 2,
};

const standaloneSeed = [
  { id: 'comic-books-of-doom', slug: 'books-of-doom', title: 'Books of Doom', fileName: 'Books of Doom.pdf', publisher: 'Marvel Comics', description: 'A standalone graphic novel about magic, memory, and the price of knowing.' },
  { id: 'comic-superman-1', slug: 'superman-1', title: 'Superman #1', fileName: 'Superman #1.pdf', publisher: 'DC Comics', description: 'A standalone adventure from the Man of Steel.' },
  { id: 'comic-other-comic', slug: 'other-comic', title: 'Other Comic', fileName: 'Other Comic.pdf', publisher: 'Independent', description: 'An independent story waiting on your shelf.' },
] as const;

async function main() {
  // Demo records are deterministic and are reset only for the demo user.
  await prisma.user.deleteMany({ where: { id: 'demo-user' } });
  await prisma.user.create({
    data: {
      id: 'demo-user',
      email: 'demo@panel.library',
      name: 'Alex Morgan',
      image: null,
      driveConnection: {
        create: {
          rootFolderId: 'demo-comics-root',
          rootFolderName: 'Comics',
          connectionStatus: 'demo',
          lastSyncedAt: new Date(),
        },
      },
    },
  });

  for (const series of seriesSeed) {
    await prisma.series.create({
      data: {
        id: series.id,
        userId: 'demo-user',
        driveFolderId: series.folder,
        slug: series.slug,
        title: series.title,
        publisher: series.publisher,
        description: series.description,
        coverImage: `/covers/${series.slug === 'secret-wars' ? 'secret-wars-1' : `${series.slug}-1`}.svg`,
        totalIssues: series.count,
      },
    });
    for (let issue = 0; issue < issueCounts[series.slug]; issue += 1) {
      const issueSlug = `${series.slug}-${issue}`;
      await prisma.comic.create({
        data: {
          id: `comic-${issueSlug}`,
          userId: 'demo-user',
          seriesId: series.id,
          driveFileId: `demo-${issueSlug}`,
          fileName: `${series.title} #${issue}.pdf`,
          slug: issueSlug,
          title: `${series.title} #${issue}`,
          issueNumber: String(issue),
          issueSort: issue,
          publisher: series.publisher,
          description: series.description,
          coverImage: `/covers/${issueSlug}.svg`,
          isStandalone: false,
          releaseDate: new Date(2024, issue % 12, 15),
        },
      });
    }
  }

  for (const comic of standaloneSeed) {
    await prisma.comic.create({
      data: {
        id: comic.id,
        userId: 'demo-user',
        seriesId: null,
        driveFileId: `demo-${comic.slug}`,
        fileName: comic.fileName,
        slug: comic.slug,
        title: comic.title,
        issueNumber: comic.slug === 'superman-1' ? '1' : null,
        issueSort: comic.slug === 'superman-1' ? 1 : 0,
        publisher: comic.publisher,
        description: comic.description,
        coverImage: `/covers/${comic.slug}.svg`,
        isStandalone: true,
        releaseDate: new Date('2025-08-20'),
      },
    });
  }

  await prisma.readingProgress.createMany({
    data: [
      { userId: 'demo-user', comicId: 'comic-secret-wars-1', lastReadPage: 3, totalPages: 6, progressPercentage: 50, lastOpenedAt: new Date() },
      { userId: 'demo-user', comicId: 'comic-batman-1', lastReadPage: 6, totalPages: 6, progressPercentage: 100, isCompleted: true, lastOpenedAt: new Date(Date.now() - 86400000) },
      { userId: 'demo-user', comicId: 'comic-books-of-doom', lastReadPage: 2, totalPages: 6, progressPercentage: 33, lastOpenedAt: new Date(Date.now() - 172800000) },
    ],
  });
  await prisma.favorite.create({ data: { userId: 'demo-user', seriesId: 'series-secret-wars' } });
  await prisma.favorite.create({ data: { userId: 'demo-user', comicId: 'comic-books-of-doom' } });
  console.log('Seeded the local demo library (19 comics, 3 series).');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
