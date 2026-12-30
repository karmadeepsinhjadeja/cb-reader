# Google Cloud Console setup

## 1. Create and configure a project

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a project for Panel.
2. Enable **Google Drive API** in APIs & Services → Library.
3. Open **APIs & Services → OAuth consent screen**.
4. Choose **External** for a personal app, enter an app name/support email, and add your Google account under **Test users**.
5. While the app is in **Testing** mode, only test users can authorize it. Publish/verify it only if you intentionally need broader access.

## 2. Create OAuth credentials

1. Open **APIs & Services → Credentials → Create Credentials → OAuth client ID**.
2. Choose **Web application**.
3. For local development add:
   - Authorized JavaScript origin: `http://localhost:3000`
   - Authorized redirect URI: `http://localhost:3000/api/auth/callback/google`
4. For production add the equivalent HTTPS origin and `https://your-domain/api/auth/callback/google`.
5. Copy the client ID and secret into `.env` on the server. Never put them in `NEXT_PUBLIC_*` variables or frontend code.

## 3. Scope decision

The default scope is:

```text
openid email profile https://www.googleapis.com/auth/drive.readonly
```

`drive.readonly` lets Panel list the existing Comics folder and read its PDFs. `drive.file` is narrower in a different way: it only covers files created or opened by the app, so it cannot reliably discover an existing personal folder. The app does not request Drive write/delete permission.

`drive.readonly` is considered sensitive/restricted by Google. A personal testing-app setup with your account as a test user does not require public verification. Publishing the OAuth consent screen or broadening access can trigger Google verification; follow the consent-screen instructions in Console. Do not work around verification by making files public.

## 4. Connect and select the root

1. Set `DEMO_MODE=false` and provide `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXTAUTH_SECRET`, and `TOKEN_ENCRYPTION_KEY`.
2. Start the app and sign in with Google.
3. Open **Settings → Google Drive → Choose folder**.
4. Select the existing `Comics` folder and save it.
5. Click **Sync library**.

The selected folder ID is stored with the user's Drive connection. The original folder structure is not changed.

## 5. Token handling and revocation

NextAuth receives the authorization code and tokens on the server. Panel encrypts access/refresh tokens with AES-256-GCM using `TOKEN_ENCRYPTION_KEY`, refreshes expired access tokens server-side, and never returns tokens to browser APIs. Use a unique key of at least 32 random characters and rotate it with a planned token re-authorization if changed.

To disconnect, use **Settings → Disconnect Google Drive**. This clears the app's stored tokens/root selection but preserves library metadata and reading progress. You can also revoke Panel's access from your Google account.
