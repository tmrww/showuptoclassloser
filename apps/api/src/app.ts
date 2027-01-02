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
  groupCourseParamSchema,
  groupIdParamSchema,
  INVITE_CODE_LENGTH,
  inviteSchema,
  courseIdParamSchema,
  setMemberCoursesSchema,
  updateCourseSchema,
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
import * as supabase from './supabase.js';

import {
  authenticate,
  matchesCourse,
  matchesGroup,
  validateFileUpload,
  validateInviteCode,
} from './middleware.js';
import { nanoid } from 'nanoid';
import { bodyLimit } from 'hono/body-limit';

const app = new Hono();

app.use('*', async (c, next) => {
  return cors({
    origin: (process.env.CORS_ORIGIN as string) ?? 'http://localhost:5173',
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowHeaders: ['Content-Type', 'Authorization'],
  })(c, next);
});

const users = new Hono()
  .get('/', (c) => {
    return c.text('alive');
  })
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
  .use('/users/*', authenticate)
  .get('/users/me', async (c) => {
    return c.json(c.get('user'), 200);
  })
  .patch(
    '/users/me',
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
  .patch('/users/me/avatar', await validateFileUpload(1024 * 1024), async (c) => {
    const file = (await c.req.parseBody()).file as File;
    try {
      const url = await supabase.uploadPublicFile('user-avatars', c.get('user').id, file);
      const done = await storage.updateUserAvatar(c.get('user').id, url);
      if (!done) throw new Error();
      return c.body(null, 204);
    } catch {
      return c.json({ error: 'Upload failed' }, 500);
    }
  })
  // users - lookup
  .get('/users/:userId', zValidator('param', userIdParamSchema), async (c) => {
    const user = await storage.getUserById(c.req.valid('param').userId);
    if (!user) return c.json({ error: 'User not found.' }, 404);
    const groups = await storage.getGroupsByIds(user.groups);
    const partialGroups = groups.map(({ name, members }) => ({
      name,
      memberCount: members.length,
    }));
    const partialUser: PartialUser = {
      id: user.id,
      displayName: user.displayName,
      introduction: user.introduction,
      avatarUrl: user.avatarUrl,
      joinedAt: user.joinedAt,
      partialGroups,
    };
    return c.json(partialUser, 200);
  });
const courses = new Hono()
  .use('/courses/*', authenticate)
  .get('/courses', async (c) => {
    return c.json(await storage.listCoursesByOwner(c.get('user').id), 200);
  })
  .post('/courses', zValidator('json', createCourseSchema), async (c) => {
    const newCourse: Course = {
      id: v7(),
      userId: c.get('user').id,
      ...c.req.valid('json'),
    };
    return c.json(await storage.createCourse(newCourse), 201);
  })
  .use('/courses/:courseId/*', zValidator('param', courseIdParamSchema), matchesCourse)
  .get('/courses/:courseId', async (c) => {
    const course = c.get('course');
    const courseUploads = await storage.listUploadsByCourse(course.id);
    return c.json({ ...course, uploads: courseUploads }, 200);
  })
  .patch('/courses/:courseId', zValidator('json', updateCourseSchema), async (c) => {
    const course = c.get('course');
    const updated = await storage.updateCourse(course.id, c.get('user').id, c.req.valid('json'));
    return c.body(null, 204);
  })
  .delete('/courses/:courseId', async (c) => {
    const course = c.get('course');
    const deleted = await storage.deleteCourse(course.id, c.get('user').id);
    if (!deleted) return c.json('Failed to delete course', 500);
    return c.body(null, 204);
  })
  .get('/courses/:courseId/uploads', async (c) => {
    const course = c.get('course');
    return c.json(await storage.listUploadsByCourse(course.id), 200);
  })
  .post('/courses/:courseId/uploads', zValidator('json', createUploadSchema), async (c) => {
    const course = c.get('course');
    const newUpload: Upload = {
      id: v7(),
      timestamp: new Date().toISOString(),
      originId: c.get('user').id,
      course: course.id,
      ...c.req.valid('json'),
    };
    const uploaded = await storage.createUpload(newUpload);
    return c.json(uploaded, 201);
  });
const groups = new Hono()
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
  .use('/groups/*', authenticate)
  .post('/groups', zValidator('json', createGroupSchema), async (c) => {
    const body = c.req.valid('json');
    const user = c.get('user');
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
  .get('/groups/:groupId', zValidator('param', groupIdParamSchema), async (c) => {
    const group = await storage.getGroupById(c.req.valid('param').groupId);
    if (!group) return c.json({ error: 'Group not found.' }, 404);
    return c.json(group, 200); // add functionality for public/private groups later
  })
  // group-scoped routes (authenticated AND group membership required)
  .use('/groups/:groupId/*', matchesGroup)
  .patch('/groups/:groupId/avatar', await validateFileUpload(1024 * 1024), async (c) => {
    const file = (await c.req.parseBody()).file as File;
    try {
      const url = await supabase.uploadPublicFile('group-avatars', c.req.param('groupId'), file);
      const done = await storage.updateGroupAvatar(c.req.param('groupId'), url);
      if (!done) throw new Error();
      return c.body(null, 204);
    } catch {
      return c.json({ error: 'Upload failed' }, 500);
    }
  })
  .patch(
    '/groups/:groupId/name',
    zValidator('json', createGroupSchema.pick({ name: true })),
    async (c) => {
      const updated = await storage.updateGroupName(
        c.req.param('groupId'),
        c.req.valid('json').name,
      );
      if (!updated) return c.json({ error: 'Failed to update group name' }, 500);
      return c.body(null, 204);
    },
  )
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
  .put(
    '/groups/:groupId/courses',
    zValidator('param', groupIdParamSchema),
    zValidator('json', setMemberCoursesSchema),
    async (c) => {
      const { groupId } = c.req.valid('param');
      const { courseIds } = c.req.valid('json');
      const updated = await storage.setMemberCourses(groupId, c.get('user').id, courseIds);
      if (!updated) return c.json({ error: 'One or more courses not found.' }, 400);
      return c.json(updated, 200);
    },
  )
  .get(
    '/groups/:groupId/courses/:courseId',
    zValidator('param', groupCourseParamSchema),
    async (c, next) => {
      const group = await storage.getGroupById(c.req.valid('param').groupId);
      if (!group?.members.some((u) => u.courses.includes(c.req.valid('param').courseId)))
        return c.json({ error: 'Course not found.' }, 404);
      await next();
    },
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
  // uploads (group side - read only; POST lives under /courses/:courseId/uploads)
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
  );
// invites (user side)
const join = new Hono()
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

const routes = app.route('/', users).route('/', courses).route('/', groups).route('/', join);
export type AppType = typeof routes;
export default routes;
