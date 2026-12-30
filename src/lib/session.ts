import { getServerSession } from 'next-auth';
import type { User } from '@prisma/client';
import { authOptions } from '@/lib/auth';
import { db } from '@/lib/db';
import { isDemoMode, validateProductionEnv } from '@/lib/env';

export const DEMO_USER_ID = 'demo-user';

/** Returns the signed-in user, or the explicitly scoped local demo user. */
export async function getCurrentUser(): Promise<User | null> {
  if (process.env.NODE_ENV === 'production' && process.env.DEMO_MODE === 'false') validateProductionEnv();
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (userId) {
    return db.user.findUnique({ where: { id: userId } });
  }
  if (isDemoMode()) {
    return db.user.findUnique({ where: { id: DEMO_USER_ID } });
  }
  return null;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new Error('UNAUTHORIZED');
  return user;
}
