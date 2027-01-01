import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { basicAuth } from 'hono/basic-auth';
import { zValidator } from '@hono/zod-validator';

import { v7 } from 'uuid';

import {
  createCourseSchema,
  createGroupSchema,
  createInviteSchema,
  createUploadSchema,
  createUserSchema,
  groupIdParamSchema,
  INVITE_CODE_LENGTH,
  inviteSchema,
  courseIdParamSchema,
  userIdParamSchema,
  userSchema,
  type Course,
  type Group,
  type Invite,
  type PartialGroup,
  type PartialUser,
  type Upload,
  userIdQuerySchema,
} from '@app/shared';
import { storage } from './storage.js';

import { authenticate, matchesGroup, validateInviteCode } from './middleware.js';
import { nanoid } from 'nanoid';

const app = new Hono();

app.use('*', async (c, next) => {
  return cors({
    origin: (process.env.CORS_ORIGIN as string) ?? 'http://localhost:5173',
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowHeaders: ['Content-Type', 'Authorization'],
  })(c, next);
});

const routes = app
  .get('/', (c) => {
    return c.text('alive');
  })
  // users
  .get(
    '/users',
    basicAuth({
      username: process.env.ADMIN_USER as string,
      password: process.env.ADMIN_PASS as string,
    }),
    async (c) => {
      return c.json(await storage.listUsers(), 200);
    },
  )
  // users - onboarding/self lookup
  .get('/users/me', authenticate, async (c) => {
    return c.json(c.get('user'), 200);
  })
  .patch(
    '/users/me',
    authenticate,
    zValidator('json', createUserSchema.pick({ displayName: true })),
    async (c) => {
      const updated = await storage.updateUserDisplayName(
        c.get('user').id,
        c.req.valid('json').displayName,
      );
      if (!updated) return c.json({ error: 'Failed to update display name' }, 500);
      return c.body(null, 204);
    },
  )
  .patch(
    '/users/me/introduction',
    authenticate,
    zValidator('json', userSchema.pick({ introduction: true })),
    async (c) => {
      const updated = await storage.updateUserIntroduction(
        c.get('user').id,
        c.req.valid('json').introduction,
      );
      if (!updated) return c.json({ error: 'Failed to update introduction' }, 500);
      return c.body(null, 204);
    },
  )
  .patch(
    '/users/me/avatar',
    authenticate,
    zValidator('json', userSchema.pick({ avatarUrl: true })),
    async (c) => {},
  )
  // users - lookup
  .get('/users/:userId', zValidator('param', userIdParamSchema), async (c) => {
    const user = await storage.getUserById(c.req.valid('param').userId);
    if (!user) return c.json({ error: 'User not found.' }, 404);
    const groups = await Promise.all(user.groups.map((id) => storage.getGroupById(id)));
    const partialGroups = groups
      .filter((g) => g !== null)
      .map(({ name, members }) => ({ name, memberCount: members.length }));
    const partialUser: PartialUser = {
      id: user.id,
      displayName: user.displayName,
      introduction: user.introduction,
      avatarUrl: user.avatarUrl,
      joinedAt: user.joinedAt,
      partialGroups,
    };
    return c.json(partialUser, 200);
  })
  // groups
  .get(
    '/groups',
    basicAuth({
      username: process.env.ADMIN_USER as string,
      password: process.env.ADMIN_PASS as string,
    }),
    async (c) => {
      return c.json(await storage.listGroups(), 200);
    },
  )
  .post('/groups', authenticate, zValidator('json', createGroupSchema), async (c) => {
    const body = c.req.valid('json');
    const user = c.get('user');
    if (!user) return c.json({ error: 'User not found.' }, 400);
    const newGroup: Group = {
      id: v7(),
      members: [
        {
          userId: user.id,
          courses: [],
        },
      ],
      invites: [],
      ...body,
    };
    return c.json(await storage.createGroup(newGroup), 201);
  })
  .get('/groups/:groupId', authenticate, zValidator('param', groupIdParamSchema), async (c) => {
    const group = await storage.getGroupById(c.req.valid('param').groupId);
    if (!group) return c.json({ error: 'Group not found.' }, 404);
    return c.json(group, 200); // add functionality for public/private groups later
  })
  // group-scoped routes (authenticated AND group membership required)
  .use('/groups/:groupId/*', authenticate, matchesGroup)
  // courses (group side)
  .get(
    '/groups/:groupId/courses',
    zValidator('param', groupIdParamSchema),
    zValidator('query', userIdQuerySchema),
    async (c) => {
      const { groupId } = c.req.valid('param');
      const { userId } = c.req.valid('query');
      if (userId) {
        return c.json(await storage.listCoursesByUser(userId, groupId), 200);
      }
      return c.json(await storage.listCoursesByGroup(groupId), 200);
    },
  )
  .post(
    '/groups/:groupId/courses',
    zValidator('param', groupIdParamSchema),
    zValidator('json', createCourseSchema),
    async (c) => {
      const { groupId } = c.req.valid('param');
      const newCourse: Course = {
        id: v7(),
        ...c.req.valid('json'),
      };
      const created = await storage.createCourse(newCourse);
      await storage.addCourseToMember(groupId, c.get('user').id, created.id);
      return c.json(created, 201);
    },
  )
  .get(
    '/groups/:groupId/courses/:courseId',
    zValidator('param', courseIdParamSchema),
    async (c) => {
      const { courseId } = c.req.valid('param');
      const [course, courseUploads] = await Promise.all([
        storage.getCourseById(courseId),
        storage.listUploadsByCourse(courseId),
      ]);
      if (!course) return c.json({ error: 'Course not found.' }, 404);
      return c.json({ ...course, uploads: courseUploads }, 200);
    },
  )
  // uploads (group side)
  .get(
    '/groups/:groupId/uploads',
    zValidator('param', groupIdParamSchema),
    zValidator('query', userIdQuerySchema),
    async (c) => {
      const { groupId } = c.req.valid('param');
      const { userId } = c.req.valid('query');
      if (userId) {
        return c.json(await storage.listUploadsByUser(userId, groupId), 200);
      }
      return c.json(await storage.listUploadsByGroup(groupId), 200);
    },
  )
  .post(
    '/groups/:groupId/uploads',
    zValidator('param', groupIdParamSchema),
    zValidator('json', createUploadSchema),
    async (c) => {
      const body = c.req.valid('json');
      const newUpload: Upload = {
        id: v7(),
        timestamp: new Date().toISOString(),
        originId: c.get('user').id,
        ...body,
      };
      const uploaded = await storage.createUpload(newUpload);
      if (!uploaded) return c.json({ error: 'Upload failed.' }, 404);
      return c.json(uploaded, 201);
    },
  )
  // invites (group side)
  .get('/groups/:groupId/invites', zValidator('param', groupIdParamSchema), async (c) => {
    return c.json((await storage.getGroupById(c.req.valid('param').groupId))!.invites, 200);
  })
  .post(
    '/groups/:groupId/invites',
    zValidator('param', groupIdParamSchema),
    zValidator('json', createInviteSchema),
    async (c) => {
      const { groupId } = c.req.valid('param');
      const newInviteCode: string = nanoid(INVITE_CODE_LENGTH);
      const newInvite: Invite = {
        code: newInviteCode,
        group: groupId,
        remainingUses: c.req.valid('json').remainingUses,
      };
      const created = await storage.createInvite(newInvite);
      if (!created) return c.json({ error: 'Failed to generate code' }, 500);
      return c.json(created, 201);
    },
  )
  // invites (user side)
  .get(
    '/join/:code',
    zValidator('param', inviteSchema.pick({ code: true })),
    validateInviteCode,
    async (c) => {
      const group = c.get('group');
      const partialGroup: PartialGroup = {
        name: group.name,
        memberCount: group.members.length,
      };
      return c.json(partialGroup, 200);
    },
  )
  .post(
    '/join/:code',
    authenticate,
    zValidator('param', inviteSchema.pick({ code: true })),
    validateInviteCode,
    async (c) => {
      const group = c.get('group');
      if (group.members.some((m) => m.userId === c.get('user').id)) return c.body(null, 204);
      const joined = await storage.useInvite(c.get('inviteCode'), c.get('user').id);
      // how would we even get here tbh
      if (!joined) return c.json({ error: 'Failed to join group' }, 500);
      return c.json(joined, 201);
    },
  );
export type AppType = typeof routes;
export default routes;
