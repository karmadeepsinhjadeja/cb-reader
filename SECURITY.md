# Security review

## Controls implemented

- **OAuth confidentiality:** Google client secret, access tokens, and refresh tokens are server-only. Tokens are encrypted with AES-256-GCM before database storage and decrypted only inside server Drive services.
- **Least privilege:** default Drive scope is `drive.readonly`; no Drive write/delete scope is requested. Existing-folder discovery correctly does not rely on `drive.file` alone.
- **Authorization / IDOR:** library, favorite, progress, metadata, and PDF handlers resolve the current user and require the comic/series to belong to that user. PDF file IDs are derived from the authorized database record, not accepted as a public URL parameter.
- **Private PDF delivery:** PDF responses use `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`; no public Drive URL or access token is exposed.
- **Session security:** NextAuth JWT sessions use a server secret, HTTP-only session cookies, and a Google sign-in callback. Demo fallback is disabled when `DEMO_MODE=false` or Google credentials are configured.
- **Input validation:** Zod validates favorite, progress, root-folder, and metadata inputs. Cover URLs are restricted to HTTPS or local paths.
- **Rate limiting:** expensive sync, folder, metadata, and search endpoints have process-local request limits; provider requests are separately paced and retry 429 responses using `Retry-After`.
- **Safe rendering:** PDF.js renders pages without text/annotation layers in the reader; the worker is served locally. Removed Drive records are hidden and reader access returns 404.
- **Metadata safety:** external responses are parsed/validated, requests are bounded, Metron calls are paced, and ambiguous matches require review. Manual metadata is preserved during sync.
- **Response headers:** global `nosniff`, referrer policy, and same-origin framing headers are configured.

## Remaining production checklist

1. Live-test Google OAuth, token refresh, shared-drive permissions, and private PDF streaming with your account. No live external integration test was possible in the credential-free workspace.
2. Put a distributed rate limiter/WAF in front of public route handlers in production. The included limiter is process-local; metadata provider pacing is implemented separately.
3. Use PostgreSQL with private network access and managed backups. SQLite is intentionally local-demo-only.
4. Review comic cover-image licensing for the deployment jurisdiction. Metadata licenses do not automatically license publisher artwork.
5. Add automated integration tests with mocked Google/Provider responses before releasing a multi-user service. The current app is designed as a private personal library.
6. Keep `DEMO_MODE=false` and Google credentials configured in production; do not expose demo credentials as a production sign-in method.

## Demo-mode boundary

When Google credentials are absent, the app automatically enables a clearly labeled local demo user and seeded sample records. This makes the UI and reader testable without pretending that Drive is connected. Production deployments must explicitly disable demo mode.
