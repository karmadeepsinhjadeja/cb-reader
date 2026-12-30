# Panel — Personal Digital Comic Book Library

Panel is a private, full-stack comic library that presents a Google Drive `Comics` folder as a virtual bookshelf. Drive remains the source of truth for PDFs; Panel handles discovery, metadata, organization, search, favorites, reading history, and the reading experience.

The app is built with Next.js App Router, strict TypeScript, Tailwind CSS, shadcn-style Radix primitives, TanStack Query, Prisma, NextAuth, Google Drive API, and react-pdf/PDF.js.

## What is working now

- Responsive, dark editorial bookshelf with series and standalone-comic classification.
- Series pages with numerically sorted issues, progress, favorites, and mark-as-read actions.
- Standalone comic details and manual metadata/cover correction.
- Immersive PDF reader with single/double-page mode, fit width/page, zoom, fullscreen, keyboard navigation, previous/next issue links, and saved progress.
- Global search across titles, issue numbers, publishers, filenames, series, and descriptions.
- Favorites, reading history, reader preferences, and manual library synchronization.
- Server-side Google OAuth and Drive service structure, encrypted token storage, user-scoped API authorization, and authenticated PDF streaming.
- Comic Vine and Metron metadata adapters with filename parsing, scored matching, ambiguity review, caching, and placeholder/manual-cover fallback.
- A complete local demo library when Google credentials are absent. Demo records and generated sample PDFs are explicitly isolated from production Drive synchronization.

## Quick start (local demo)

Requirements: Node.js 18.18+ and Yarn 1.22+.

```bash
yarn install
cp .env.example .env
# The included local .env uses SQLite and DEMO_MODE=true.
yarn setup
yarn dev
```

Open `http://localhost:3000`. The demo library contains 19 sample comics in 3 series plus standalone titles. It is intended for UI and reader verification only; it is not a replacement for your Drive collection.

Useful commands:

```bash
yarn typecheck       # strict TypeScript
yarn build           # production build
yarn start           # serve the production build
yarn db:push         # apply the Prisma schema to the local database
yarn db:seed         # reset and reseed only the demo user
yarn prisma studio   # inspect the local database
```

`yarn setup` runs Prisma generation, schema push, and the demo seed. For a real database migration workflow, see [Database](#database).

## Google Drive setup

The complete console walkthrough is in [docs/GOOGLE_CLOUD.md](docs/GOOGLE_CLOUD.md). In short:

1. Create a Google Cloud project and enable **Google Drive API**.
2. Configure the OAuth consent screen and add your Google account as a testing user while the app is in testing mode.
3. Create an OAuth **Web application** client.
4. Add `http://localhost:3000` as an authorized JavaScript origin and `http://localhost:3000/api/auth/callback/google` as an authorized redirect URI.
5. Set these server environment variables:

```dotenv
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_DRIVE_SCOPES=openid email profile https://www.googleapis.com/auth/drive.readonly
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=a-long-random-secret
TOKEN_ENCRYPTION_KEY=at-least-32-random-characters
DEMO_MODE=false
```

**Use `drive.readonly`, not only `drive.file`.** `drive.file` is limited to files created or opened by this app and is not sufficient to enumerate an existing personal `Comics` folder. Read-only access is the least-privilege scope that supports the requested discovery workflow. The app never needs write or delete access to your Drive.

Google may require OAuth verification for sensitive/restricted scopes when the consent screen is published or used beyond testing users. Keep the app in testing mode for a personal collection, or complete Google's verification process for a broader deployment. Never make the Comics folder public to display PDFs.

After signing in, open **Settings → Google Drive → Choose folder**, select your existing `Comics` folder, and run **Sync library**.

### Discovery and synchronization behavior

- Immediate child folders of the selected root become series; root-level PDFs become standalone comics.
- PDFs inside series folders (including nested folders) are discovered with paginated Drive requests.
- Drive file IDs are stable identifiers. Renames update the existing record instead of creating a duplicate.
- Missing files/folders are marked removed and hidden, so old reader links do not remain broken. Their metadata/progress records are preserved and can be restored by a later sync.
- Existing reading progress, favorites, and manually corrected metadata are preserved.
- Duplicate filenames receive a stable Drive-ID suffix for their local slug.
- Empty folders and unsupported file types are handled without breaking the shelf.
- After the initial scan, the Drive Changes API checks for changes. If there are no changes, no root rescan is needed. If changes are reported (or the change token expires), Panel rescans only the selected Comics root. This is a deliberate practical fallback, not a claim of per-file incremental indexing.

## Metadata and cover discovery

Filename parsing understands patterns such as `Secret Wars #1.pdf`, `Batman Issue 2.pdf`, and decimal/variant issue labels. Issues are sorted by their numeric value, so `#0, #1, #2, #10` is correct.

Metadata lookups run only on the server and only when a provider is configured. Candidates are scored using normalized series names, issue numbers, and available publisher information. A weak or tied match is marked **Review match** rather than automatically trusted. Requests are serialized and paced (including Metron's 20/minute ceiling and Comic Vine's hourly ceiling), and 429 responses honor `Retry-After`.

| Provider | Setup | Important terms / limits |
| --- | --- | --- |
| Comic Vine | `COMICVINE_API_KEY` from your Comic Vine account | API key required; non-commercial use only; officially supported limit is 200 requests per resource/hour; attribution and no-redistribution terms apply. |
| Metron | `METRON_API_TOKEN` (or `METRON_API_KEY` as an alias) from your Metron account | Bearer token auth; current published standard limits are 20 requests/minute and 5,000 requests/day; metadata is CC BY-SA 4.0 with attribution/share-alike terms. |

Provider documentation: [Comic Vine API terms](https://comicvine.gamespot.com/api/), [Metron API best practices](https://metron-project.github.io/blog/api-best-practices), [Metron commercial use and cover-image guidance](https://metron-project.github.io/blog/commercial-api-use).

**Cover-image rights are separate from metadata licensing.** Metron explicitly does not grant a cover-image license through its metadata license; Comic Vine also restricts redistribution. Panel stores provider cover URLs rather than re-hosting images and displays attribution/source information where applicable. For a production public deployment, review publisher/creator permissions or use your own licensed artwork. Manual cover URLs and the built-in placeholder are always available.

To correct a match, open a comic's details page and choose **Edit details**. Manual corrections set a preservation flag so future Drive syncs do not overwrite them. **Find match** can be used again only when the record has not been manually corrected.

These integrations are implemented but **not live-tested without your API credentials**. The demo uses local artwork and does not call either provider.

## Database

The checked-in Prisma schema is in `prisma/schema.prisma`. SQLite (`file:./dev.db`) makes the local demo zero-infrastructure. It includes users, Drive connections, series, comics, reading progress, favorites, stable Drive IDs, manual-metadata flags, removal markers, indexes, unique constraints, and cascade rules.

For PostgreSQL/Supabase production:

1. Create a PostgreSQL database and set `DATABASE_URL` to its connection string.
2. Change the Prisma datasource `provider` from `sqlite` to `postgresql`.
3. Generate a PostgreSQL migration with `yarn prisma migrate dev --name init` (or use your migration workflow), then run `yarn prisma migrate deploy` in CI/deployment.
4. Run `yarn prisma generate` before `yarn build`.

The initial SQLite migration is included at `prisma/migrations/20261228000000_init` and was verified against a fresh test database with `yarn prisma migrate deploy`. SQLite's `db push` workflow is convenient for local development but is not the recommended production migration path. Do not share a SQLite file between serverless instances.

## Deployment (Vercel-compatible)

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). The important settings are:

- Node.js runtime (not Edge) for Prisma, Google API streams, and encryption.
- `NEXTAUTH_URL` set to the public HTTPS origin.
- The Google redirect URI set to `https://your-domain/api/auth/callback/google`.
- PostgreSQL `DATABASE_URL`, `NEXTAUTH_SECRET`, and a strong `TOKEN_ENCRYPTION_KEY`.
- Build command: `yarn prisma generate && yarn build`.
- Start command: `yarn start`.

## Security

See [SECURITY.md](SECURITY.md) for the review and remaining production checklist. OAuth tokens are AES-256-GCM encrypted at rest, are never returned by library APIs, and are never stored in localStorage. PDF responses are authorized against the current user's own comic record and use private/no-store headers.

## Verification status

- `yarn typecheck` passes with strict TypeScript.
- `yarn build` passes with Next.js 14.2.35; the production server was smoke-tested successfully.
- Browser checks verified the bookshelf, PDF canvas rendering, next-page navigation, double-page mode, zoom, search/filtering, and saved progress without console errors.
- The local Prisma schema, demo seed, and initial SQLite migration were applied successfully.
- Google OAuth, live Drive enumeration/streaming, Comic Vine, and Metron require real credentials and have **not** been claimed as live-tested.

## Main routes

| Route | Purpose |
| --- | --- |
| `/` | Bookshelf and collection filters |
| `/library/series/[slug]` | Series issues and reading actions |
| `/comic/[id]` | Comic details and metadata correction |
| `/reader/[id]` | Authenticated PDF reader |
| `/search` | Global collection search |
| `/favorites` | Saved comics and series |
| `/history` | Reading history and resume links |
| `/settings` | Drive, sync, account, and reader preferences |
| `/login` | Google/demo sign-in |

API routes live under `src/app/api`; sensitive Drive and metadata calls remain server-only.
