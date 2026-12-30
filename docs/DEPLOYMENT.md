# Deployment

## Vercel / Node runtime

Use the Node.js runtime for all routes. Prisma, `googleapis`, AES-GCM token encryption, and PDF streaming are not Edge-compatible.

Recommended build settings:

```text
Install command: yarn install --frozen-lockfile
Build command: yarn prisma migrate deploy && yarn build
Start command: yarn start
Node version: 20.x
```

Set these environment variables in the deployment dashboard:

```text
DATABASE_URL=postgresql://...:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://...:5432/postgres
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

Add the production Google redirect URI `https://your-domain/api/auth/callback/google` in Google Cloud Console. For Supabase on Vercel, use the transaction pooler URL (port `6543`) for `DATABASE_URL` and the session pooler URL (port `5432`) for `DIRECT_URL`. Set the Vercel build command to run `yarn prisma migrate deploy && yarn build`; the checked-in PostgreSQL migration creates the tables on the first deploy. Never run the demo `yarn setup` script against production.

## Production checklist

- Confirm all routes use Node runtime and the PDF worker is included in `public/`.
- Set a strong session secret and token encryption key; keep them out of source control.
- Restrict database network access and rotate credentials regularly.
- Add your hosting provider's WAF/rate limits for public API endpoints; metadata requests are already paced server-side.
- Review provider attribution and cover-image rights before publishing a public collection.
- Test sign-in, root selection, initial sync, PDF streaming, progress persistence, and token refresh with real credentials.
- Keep `DEMO_MODE=false` in production. Demo mode is only a local fallback when credentials are absent.
