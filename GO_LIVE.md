# Panel — Go Live Checklist

Use this guide to move Panel from the local demo to a live production app where your real Google Drive comics are discoverable and readable throughout the site.

> **Current state:** the local demo works without credentials. Google Drive, Comic Vine, and Metron require your real accounts and credentials. The demo data and sample PDFs are not your collection and should not be deployed as your production library.

Replace `https://comics.example.com` below with your actual public HTTPS URL.

## 1. Choose the production URL and database

1. Choose a public domain, for example `https://comics.example.com`.
2. Use HTTPS.
3. Create a managed **PostgreSQL** database (Supabase, Neon, Railway, or another provider is fine).
4. Copy its connection string. It will look like:

   ```text
   postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public
   ```

Do **not** use `file:./dev.db` or a local SQLite file for a serverless production deployment. SQLite cannot be shared safely between Vercel instances.

## 2. Switch Prisma from SQLite to PostgreSQL

The checked-in schema currently uses SQLite for the local demo.

1. Back up any local data you want to keep.
2. In `prisma/schema.prisma`, change:

   ```prisma
   datasource db {
     provider = "sqlite"
     url      = env("DATABASE_URL")
   }
   ```

   to:

   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```

3. Generate the Prisma client:

   ```bash
   yarn prisma generate
   ```

### Apply the schema to the new database

The repository currently contains a **SQLite** migration. Do not run that SQLite SQL against PostgreSQL.

For a fresh production database, use a clean production migration history:

1. Keep a backup of the existing `prisma/migrations` folder.
2. In a production branch or clean migration directory, generate a new PostgreSQL migration from the updated schema:

   ```bash
   yarn prisma migrate diff \
     --from-empty \
     --to-schema-datamodel prisma/schema.prisma \
     --script
   ```

3. Save that output as `migration.sql` in a new migration directory, and set `prisma/migrations/migration_lock.toml` to:

   ```toml
   provider = "postgresql"
   ```

4. Apply the new migration with the production database connection available:

   ```bash
   yarn prisma migrate deploy
   ```

For a quick initial setup only, `yarn prisma db push` can create the tables instead, but use a proper migration workflow for subsequent schema changes and production releases.

Do not run `yarn setup` on the production database. It is intended for the local demo seed.

## 3. Configure Google Cloud OAuth

Follow the full walkthrough in [docs/GOOGLE_CLOUD.md](docs/GOOGLE_CLOUD.md), then use these production values:

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project.
3. Enable **Google Drive API**.
4. Configure the **OAuth consent screen**.
   - While testing, add your Google account under **Test users**.
   - If you publish the app or broaden access, follow Google's verification process for the requested scopes.
5. Create **Credentials → OAuth client ID → Web application**.
6. Add these authorized URLs:

   ```text
   Authorized JavaScript origin:
   https://comics.example.com

   Authorized redirect URI:
   https://comics.example.com/api/auth/callback/google
   ```

7. If you also test locally, add the corresponding local origin and callback:

   ```text
   http://localhost:3000
   http://localhost:3000/api/auth/callback/google
   ```

Use this scope:

```text
openid email profile https://www.googleapis.com/auth/drive.readonly
```

**Do not use only `drive.file`.** It does not reliably enumerate an existing personal `Comics` folder. Panel does not need Drive write or delete permission.

Never make your Drive folder public to make PDFs readable. Panel streams private PDFs through an authorized server route.

## 4. Add production environment variables

Add these in your hosting provider's environment-variable settings, not in frontend code and not in a committed `.env` file:

```dotenv
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
NEXTAUTH_URL="https://comics.example.com"
NEXTAUTH_SECRET="replace-with-a-long-random-secret"
TOKEN_ENCRYPTION_KEY="replace-with-at-least-64-random-characters"
GOOGLE_CLIENT_ID="your-google-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
GOOGLE_DRIVE_SCOPES="openid email profile https://www.googleapis.com/auth/drive.readonly"
DEMO_MODE="false"

# Optional metadata providers:
COMICVINE_API_KEY=""
METRON_API_TOKEN=""
```

Generate strong secrets with a password manager or a command such as:

```bash
openssl rand -base64 48
openssl rand -hex 32
```

Important rules:

- `NEXTAUTH_URL` must be the exact public production origin.
- `TOKEN_ENCRYPTION_KEY` must contain at least 32 characters; use a long random value.
- Never use `NEXT_PUBLIC_` for Google credentials, Drive tokens, database credentials, or metadata tokens.
- If you change `TOKEN_ENCRYPTION_KEY`, existing encrypted tokens cannot be decrypted. Plan to disconnect and re-authorize Google Drive afterward.
- Keep `.env` and secret values out of source control.

## 5. Deploy to Vercel

Import the repository into Vercel and use these settings:

```text
Node.js version: 20.x
Install command: yarn install --frozen-lockfile
Build command: yarn prisma generate && yarn build
Start command: yarn start
```

Use the **Node.js runtime**, not the Edge runtime, for Prisma, Google Drive requests, token encryption, and PDF streaming.

Before deploying:

- Confirm the PostgreSQL migration has been applied.
- Add all production environment variables.
- Confirm `public/pdf.worker.min.mjs` is included in the repository/build.
- Keep `DEMO_MODE=false`.
- Check the deployment logs after the first build.

For future schema changes, run `yarn prisma migrate deploy` as part of the release process with `DATABASE_URL` available, then run the normal build/deploy.

## 6. Connect your real Drive library

1. Open the live site and go to `/login`.
2. Sign in with the Google account that owns your comics.
3. Open **Settings → Google Drive → Choose folder**.
4. Select your existing **Comics** folder. Do not reorganize it.
5. Click **Sync library**.
6. Confirm that:
   - Folders such as `Secret Wars`, `Batman`, and `Spider-Man` appear as series.
   - Root PDFs such as `Books of Doom.pdf` appear as standalone comics.
   - Issues are ordered numerically (`#0`, `#1`, `#2`, …, `#10`).
   - The last-synchronized timestamp updates.

The app preserves Drive file IDs as stable identifiers. Renames update records, and removed files are hidden instead of leaving broken reader links.

## 7. Optionally enable automatic metadata and covers

Automatic metadata is optional; manual details and placeholder covers work without it.

### Comic Vine

- Create an account and obtain an API key.
- Add `COMICVINE_API_KEY` to the server environment.
- Review its non-commercial terms, attribution requirement, caching expectation, and hourly rate limits.

### Metron

- Create an API token from your Metron account.
- Add `METRON_API_TOKEN` to the server environment.
- Review Metron's current rate limits and metadata license/attribution requirements.

**Cover-image rights are separate from metadata licensing.** Review publisher/creator permissions before publishing a public collection. Panel stores provider cover URLs rather than re-hosting the images, and manual cover URLs remain available.

After enabling a provider, use a comic details page → **Find match** to test it. Weak or uncertain matches are marked for review rather than trusted automatically.

## 8. Test the whole app live

Use your real Google account and a small test folder first if possible.

- [ ] Google sign-in works on the production domain.
- [ ] Drive folder selection works and the selected folder is saved.
- [ ] Initial sync discovers both series folders and root-level PDFs.
- [ ] Series pages open and issues are numerically sorted.
- [ ] Standalone comics open the correct PDF.
- [ ] PDF reader renders pages without downloading the file manually.
- [ ] Single-page and double-page modes work.
- [ ] Zoom, fit width/page, fullscreen, and keyboard navigation work.
- [ ] Previous/next issue links work.
- [ ] Last-read page and progress survive a refresh and a new browser session.
- [ ] Favorites work for comics and series.
- [ ] Reading history shows recently opened issues.
- [ ] Search finds titles, issue numbers, publishers, filenames, and descriptions.
- [ ] Manual metadata and cover corrections survive another sync.
- [ ] A newly added Drive PDF appears after sync.
- [ ] A deleted/removed Drive PDF disappears after sync instead of producing a broken reader link.
- [ ] Invalid or another user's comic ID returns an authorization/not-found response, not a PDF.
- [ ] Mobile, tablet, and desktop layouts are usable.
- [ ] Disconnect/reconnect Google Drive works.
- [ ] Access-token refresh works after the stored token expires or Google Drive is re-authorized.

## 9. Production hardening and rollback

- Add a WAF and distributed rate limiting at the hosting layer; the included limiter is process-local.
- Monitor deployment logs and database errors.
- Enable database backups and test restoring them.
- Restrict database network access and rotate credentials/secrets regularly.
- Keep OAuth and metadata credentials server-side only.
- Review provider attribution and cover-image licensing for your deployment.
- Keep a rollback deployment and a database backup before schema changes.
- Do not expose the demo sign-in or seed data as a production authentication method.

## Quick production commands

Run these from your development/release environment with the correct `.env` or environment variables loaded:

```bash
yarn install --frozen-lockfile
yarn prisma generate
yarn prisma migrate deploy
yarn typecheck
yarn build
```

Then deploy the production build using the Vercel settings above.

## Related guides

- [Google Cloud Console setup](docs/GOOGLE_CLOUD.md)
- [Deployment notes](docs/DEPLOYMENT.md)
- [Security review](SECURITY.md)
- [Main README](README.md)
