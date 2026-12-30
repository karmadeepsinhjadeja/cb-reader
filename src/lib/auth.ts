import type { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import { db } from '@/lib/db';
import { isDemoMode } from '@/lib/env';
import { encryptToken } from '@/lib/tokens';

const googleScope = process.env.GOOGLE_DRIVE_SCOPES ||
  'openid email profile https://www.googleapis.com/auth/drive.readonly';

const providers: NextAuthOptions['providers'] = [
  GoogleProvider({
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
    authorization: {
      params: {
        scope: googleScope,
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  }),
];

if (isDemoMode()) {
  providers.push(
    CredentialsProvider({
      id: 'demo',
      name: 'Demo library',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!isDemoMode() || credentials?.email !== 'demo@panel.library' || credentials?.password !== 'demo') {
          return null;
        }
        const user = await db.user.findUnique({ where: { id: 'demo-user' } });
        if (!user) return null;
        return { id: user.id, email: user.email, name: user.name, image: user.image };
      },
    }),
  );
}

export const authOptions: NextAuthOptions = {
  providers,
  secret: process.env.NEXTAUTH_SECRET,
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider !== 'google') return true;
      if (!user.email) return false;
      try {
        const databaseUser = await db.user.upsert({
          where: { email: user.email },
          create: {
            email: user.email,
            name: user.name,
            image: user.image,
            googleId: account.providerAccountId,
          },
          update: {
            name: user.name,
            image: user.image,
            googleId: account.providerAccountId,
          },
        });
        // NextAuth's JWT callback uses this id to authorize library queries.
        user.id = databaseUser.id;
        const refreshToken = account.refresh_token
          ? encryptToken(account.refresh_token)
          : undefined;
        const accessToken = account.access_token ? encryptToken(account.access_token) : undefined;
        await db.driveConnection.upsert({
          where: { userId: databaseUser.id },
          create: {
            userId: databaseUser.id,
            connectionStatus: 'connected',
            refreshTokenEncrypted: refreshToken ?? null,
            accessTokenEncrypted: accessToken ?? null,
            tokenExpiresAt: account.expires_at ? new Date(account.expires_at * 1000) : null,
          },
          update: {
            connectionStatus: 'connected',
            ...(refreshToken ? { refreshTokenEncrypted: refreshToken } : {}),
            ...(accessToken ? { accessTokenEncrypted: accessToken } : {}),
            tokenExpiresAt: account.expires_at ? new Date(account.expires_at * 1000) : null,
          },
        });
        return true;
      } catch (error) {
        console.error('Unable to persist Google Drive authorization:', error);
        return false;
      }
    },
    async jwt({ token, user }) {
      if (user) token.userId = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user) session.user.id = token.userId ?? token.sub ?? '';
      return session;
    },
  },
};
