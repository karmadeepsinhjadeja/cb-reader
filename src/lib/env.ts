export function isDemoMode(): boolean {
  if (process.env.DEMO_MODE === 'false') return false;
  // Demo identity is only a credential-free local fallback. Real Google
  // configuration always requires an authenticated session.
  return !hasGoogleConfig();
}

export function hasGoogleConfig(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function validateProductionEnv(): void {
  const required = ['DATABASE_URL', 'NEXTAUTH_SECRET', 'NEXTAUTH_URL', 'TOKEN_ENCRYPTION_KEY'];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  if (!isDemoMode() && (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET)) {
    throw new Error('Google OAuth credentials are required when DEMO_MODE is false.');
  }
}
