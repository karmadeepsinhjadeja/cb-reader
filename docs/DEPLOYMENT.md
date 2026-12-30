# Deployment

## Vercel / Node runtime

Use the Node.js runtime for all routes. Prisma, `googleapis`, AES-GCM token encryption, and PDF streaming are not Edge-compatible.

Recommended build settings:

```text
Install command: yarn install --frozen-lockfile
Build command: yarn prisma generate && yarn build
Start command: yarn start
Node version: 20.x
```

Set these environment variables in the deployment dashboard:

```text
DATABASE_URL=postgresql://...
NEXTAUTH_URL=https://your-domain
NEXTAUTH_SECRET=long-random-secret
TOKEN_ENCRYPTION_KEY=long-random-encryption-key
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_DRIVE_SCOPES=openid email profile https://www.googleapis.com/auth/drive.readonly
DEMO_MODE=false
COMICVINE_API_KEY=optional
METRON_API_TOKEN=optional
```

Add the production Google redirect URI `https://your-domain/api/auth/callback/google` in Google Cloud Console. Use a managed PostgreSQL/Supabase database rather than a local SQLite file. Apply migrations with `yarn prisma migrate deploy` as part of release, after generating a PostgreSQL migration from the Prisma schema.

## Production checklist

- Confirm all routes use Node runtime and the PDF worker is included in `public/`.
- Set a strong session secret and token encryption key; keep them out of source control.
- Restrict database network access and rotate credentials regularly.
- Add your hosting provider's WAF/rate limits for public API endpoints; metadata requests are already paced server-side.
- Review provider attribution and cover-image rights before publishing a public collection.
- Test sign-in, root selection, initial sync, PDF streaming, progress persistence, and token refresh with real credentials.
- Keep `DEMO_MODE=false` in production. Demo mode is only a local fallback when credentials are absent.
