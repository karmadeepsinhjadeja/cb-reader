# Personal Digital Comic Book Library — Implementation Plan

## Context
Building a premium, production-quality Next.js web app that turns a user's Google Drive
"Comics" folder into a beautiful virtual bookshelf + PDF reader. Drive stays the file store;
the app is the presentation / organization / discovery / reading layer.

## Environment realities (this sandbox)
- Empty repo. Node 20, npm available (yarn will be installed).
- No Google OAuth creds, no real Google Drive, no Comic Vine/Metron key, no hosted Postgres.
- Per project rules: implement the integration *structure* correctly, document required setup,
  and provide a **runnable local fallback** (demo data + local SQLite) so the app actually works
  end-to-end without external credentials. Do NOT pretend integrations were tested live.

## Stack decisions
- Next.js 14 (App Router) + TypeScript (strict) + Tailwind + shadcn-style primitives (hand-built,
  radix-based, no CLI needed).
- TanStack Query (server state) + Zustand (light client UI state).
- Framer Motion + Lucide React for motion/icons.
- react-pdf (pdfjs) for the reader.
- Prisma ORM. Default datasource = **SQLite** (runs locally with zero external deps); README documents
  swapping to PostgreSQL/Supabase for Vercel production.
- next-auth v4 for sessions, with a Google provider (env-gated) + a Credentials "demo" provider when
  Google creds are absent, so the app is fully usable locally.
- Google Drive access via `googleapis`, server-side only. Tokens encrypted at rest in DB.
- Comic metadata via Comic Vine + Metron (env-gated) with filename parsing, scoring matcher, and a
  generated placeholder cover fallback (SVG) when no provider key.

## Architecture (feature-oriented)
src/app            routes + route handlers (api)
src/features/*     auth, google-drive, library, series, comics, comic-reader, metadata, favorites,
                   reading-progress, search, sync
src/components/*   layout, navigation, common, cards, reader
src/lib            db (prisma), auth, google, metadata, utils, env validation
src/types          shared types
prisma             schema + seed

## Phases
1. Foundation: scaffold, configs, design system, layout/nav.
2. UI + data model: DB schema, types, seed, library/series/comic UI with local data.
3. Auth + Drive service (env-gated) + scanning/classification + sync endpoint.
4. Metadata + cover discovery (parser, matcher, placeholder cover).
5. PDF reader (route handler proxy + react-pdf, zoom/fullscreen/progress/keyboard).
6. Library features: favorites, search, history, settings, filtering/sorting.
7. Security + prod readiness: env validation, authz/IDOR guards, docs (README, .env.example,
   setup, deploy, security report).

## Verification
- `yarn tsc --noEmit` and `yarn build` must pass.
- App must run with `yarn dev` in demo mode (no creds) and show a full, navigable library.
- All external integrations present, server-side, documented, and env-gated.


## Completion status (verified in workspace)

- [x] Foundation, responsive editorial UI, data model, seed, and local demo assets.
- [x] Library, series, comic details, favorites, history, search, and settings pages.
- [x] Server-side OAuth/Drive service, encrypted tokens, folder discovery/classification, sync, and authorized PDF streaming.
- [x] Filename metadata parser, provider adapters, scored matching/review state, and manual correction preservation.
- [x] PDF.js reader with navigation, layouts, zoom, fullscreen, keyboard controls, and persistent progress.
- [x] Strict typecheck and Next.js 14.2.35 production build pass.
- [x] Browser smoke tests pass for library rendering and reader interactions.
- [x] Initial SQLite migration applies to a fresh database.
- [ ] Live Google Drive and external metadata-provider verification requires the user's real credentials; setup and limitations are documented rather than claimed as tested.
