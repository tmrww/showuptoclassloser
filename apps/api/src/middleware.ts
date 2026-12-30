import { defineMiddleware } from 'hono/handler';

import { createRemoteJWKSet, jwtVerify } from 'jose';
import { storage } from './storage.js';
import type { Group, User } from '@app/shared';

// auth
const JWKS = createRemoteJWKSet(
  new URL(
    `https://${process.env.SUPABASE_PROJ_ID as string}.supabase.co/auth/v1/.well-known/jwks.json`,
  ),
);
export const authenticate = defineMiddleware<{
  Variables: { user: User };
}>(async (c, next) => {
  const authHeader = c.req.header('Authorization');
  if (!authHeader?.startsWith('Bearer '))
    return c.json({ error: 'Missing authentication token' }, 401);

  const token = authHeader.slice(7);
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://${process.env.SUPABASE_PROJ_ID}.supabase.co/auth/v1`,
      audience: 'authenticated',
    });
    const userId = payload.sub;
    if (!userId) return c.json({ error: 'Missing user id' }, 401);
    const user = await storage.getUserById(userId);
    if (!user) return c.json({ error: 'User does not exist' }, 401);
    c.set('user', user);
    await next();
  } catch {
    return c.json({ error: 'Invalid or expired token' }, 401);
  }
});

export const matchesGroup = defineMiddleware<{ Variables: { user: User } }, '/groups/:id/*'>(
  async (c, next) => {
    const user = c.get('user');
    if (!user?.groups.includes(c.req.param('id')))
      return c.json({ error: 'User not in group.' }, 403);
    await next();
  },
);

export const validateInviteCode = defineMiddleware<
  { Variables: { inviteCode: string; group: Group } },
  '/join/:code/*'
>(async (c, next) => {
  const code = c.req.param('code'); // should work since i validated earlier
  const invite = await storage.getInviteByCode(code);
  if (!invite || invite.remainingUses <= 0) return c.json({ error: 'Invite not found' }, 400);
  const group = await storage.getGroupById(invite.group);
  if (!group) return c.json({ error: 'Group not found' }, 500);
  c.set('inviteCode', code);
  c.set('group', group);
  await next();
});
