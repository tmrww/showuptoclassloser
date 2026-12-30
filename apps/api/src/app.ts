import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { basicAuth } from 'hono/basic-auth';
import { zValidator } from '@hono/zod-validator';

import { v7 } from 'uuid';

import {
  createClassSchema,
  createGroupSchema,
  createInviteSchema,
  createUploadSchema,
  createUserSchema,
  INVITE_CODE_LENGTH,
  inviteSchema,
  type Class,
  type Group,
  type Invite,
  type PartialGroup,
  type Upload,
  type User,
} from '@app/shared';
import { storage } from './storage.js';

import { authenticate, matchesGroup, validateInviteCode } from './middleware.js';
import { nanoid } from 'nanoid';

console.log(createClassSchema.shape);

const app = new Hono();

app.use('*', async (c, next) => {
  return cors({
    origin: (process.env.CORS_ORIGIN as string) ?? 'http://localhost:5173',
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
  })(c, next);
});

const routes = app
  .get('/', (c) => {
    return c.text('alive');
  })
  // classes
  .get('/classes', async (c) => {
    return c.json(await storage.listClasses(), 200);
  })
  .post('/classes', zValidator('json', createClassSchema), async (c) => {
    const body = c.req.valid('json');
    const newClass: Class = {
      id: v7(),
      ...body,
    };
    return c.json(await storage.createClass(newClass), 201);
  })
  // uploads
  .get('/uploads', async (c) => {
    return c.json(await storage.listUploads(), 200);
  })
  .post('/uploads', zValidator('json', createUploadSchema), async (c) => {
    const body = c.req.valid('json');
    const newUpload: Upload = {
      id: v7(),
      timestamp: new Date().toISOString(),
      ...body,
    };
    const uploaded = await storage.createUpload(newUpload);
    if (!uploaded) return c.json({ error: 'Upload failed.' }, 404);
    return c.json(uploaded, 201);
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
  .post('/users', zValidator('json', createUserSchema), async (c) => {
    const body = c.req.valid('json');
    const newUser: User = {
      id: v7(),
      displayName: body.displayName,
      groups: [],
    };
    return c.json(await storage.createUser(newUser), 201);
  })
  // users - onboarding/self lookup
  .get('/users/me', authenticate, async (c) => {
    return c.json(await storage.getUserById(c.get('userId')), 200);
  })
  .patch('/users/me', authenticate, zValidator('json', createUserSchema), async (c) => {
    const updated = await storage.updateUser(c.get('userId'), c.req.valid('json').displayName);
    if (!updated) return c.json({ error: 'Failed to update display name' }, 500);
    return c.body(null, 204);
  })
  // users - lookup
  .get('/users/:user_id', async (c) => {
    const user = await storage.getUserById(c.req.param('user_id'));
    if (!user) return c.json({ error: 'User not found.' }, 404);
    return c.json(user, 200);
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
    const user = await storage.getUserById(c.get('userId'));
    if (!user) return c.json({ error: 'User not found.' }, 400);
    const newGroup: Group = {
      id: v7(),
      members: [
        {
          userId: user.id,
          classes: [],
        },
      ],
      invites: [],
      ...body,
    };
    return c.json(await storage.createGroup(newGroup), 201);
  })
  .get('/groups/:group_id', async (c) => {
    const group = await storage.getGroupById(c.req.param('group_id'));
    if (!group) return c.json({ error: 'Group not found.' }, 404);
    return c.json(group, 200); // add functionality for public/private groups later
  })
  // invites (group side)
  .use('/groups/:group_id/*', authenticate, matchesGroup)
  .get('/groups/:group_id/invites', async (c) => {
    return c.json((await storage.getGroupById(c.req.param('group_id')))!.invites, 200);
  })
  .post('/groups/:group_id/invites', zValidator('json', createInviteSchema), async (c) => {
    const groupId = c.req.param('group_id');
    const newInviteCode: string = nanoid(INVITE_CODE_LENGTH);
    const newInvite: Invite = {
      code: newInviteCode,
      group: groupId,
      remainingUses: c.req.valid('json').remainingUses,
    };
    const created = await storage.createInvite(newInvite);
    if (!created) return c.json({ error: 'Failed to generate code' }, 500);
    return c.json(created, 201);
  })
  // invites (user side)
  .get(
    '/join/:code',
    zValidator('param', inviteSchema.pick({ code: true })),
    validateInviteCode,
    async (c) => {
      const group = (await storage.getGroupById(c.get('groupId')))!;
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
      const group = (await storage.getGroupById(c.get('groupId')))!;
      if (group.members.some((m) => m.userId === c.get('userId'))) return c.body(null, 204);
      const joined = await storage.useInvite(c.get('inviteCode'), c.get('userId'));
      // how would we even get here tbh
      if (!joined) return c.json({ error: 'Failed to join group' }, 500);
      return c.json(joined, 201);
    },
  );
export type AppType = typeof routes;
export default routes;
