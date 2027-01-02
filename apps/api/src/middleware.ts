import { defineMiddleware } from 'hono/handler';

import { createRemoteJWKSet, jwtVerify } from 'jose';
import { storage } from './storage.js';
import { fileUploadSchema, type Course, type Group, type User } from '@app/shared';
import { every } from 'hono/combine';
import { bodyLimit } from 'hono/body-limit';
import { zValidator } from '@hono/zod-validator';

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
  let userId: string | undefined;
  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://${process.env.SUPABASE_PROJ_ID}.supabase.co/auth/v1`,
      audience: 'authenticated',
    });
    userId = payload.sub;
  } catch (err) {
    console.error('JWT verification failed:', err);
    return c.json({ error: 'Invalid or expired token' }, 401);
  }

  if (!userId) return c.json({ error: 'Missing user id' }, 401);
  let user = await storage.getUserById(userId);
  if (!user && !process.env.DATABASE_URL) {
    user = await storage.createUser({
      id: userId,
      displayName: 'Guest',
      introduction: 'User has not set an introduction',
      avatarUrl: null,
      groups: [],
      onboarded: false,
      joinedAt: new Date().toISOString(),
    });
  }
  if (!user) return c.json({ error: 'User does not exist' }, 401);
  c.set('user', user);
  await next();
});

export const matchesGroup = defineMiddleware<{ Variables: { user: User } }, '/groups/:groupId/*'>(
  async (c, next) => {
    const user = c.get('user');
    if (!user.groups.includes(c.req.param('groupId')))
      return c.json({ error: 'User not in group.' }, 403);
    await next();
  },
);

// run after matchesGroup; loads the group and rejects non-hosts
export const requireHost = defineMiddleware<
  { Variables: { user: User; group: Group } },
  '/groups/:groupId/*'
>(async (c, next) => {
  const group = await storage.getGroupById(c.req.param('groupId'));
  if (!group) return c.json({ error: 'Group not found.' }, 404);
  if (group.hostId !== c.get('user').id)
    return c.json({ error: 'Only the group host can do this.' }, 403);
  c.set('group', group);
  await next();
});

export const matchesCourse = defineMiddleware<
  { Variables: { user: User; course: Course } },
  '/courses/:courseId/*'
>(async (c, next) => {
  const user = c.get('user');
  const course = await storage.getCourseById(c.req.param('courseId'));
  if (!(course?.userId === user.id)) return c.json({ error: 'No course exists for user.' }, 404);
  c.set('course', course);
  await next();
});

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

export const validateFileUpload = async (maxSize: number) => {
  return every(bodyLimit({ maxSize }), zValidator('form', fileUploadSchema));
};
