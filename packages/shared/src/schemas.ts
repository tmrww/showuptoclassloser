import { z } from 'zod';

export const INVITE_CODE_LENGTH: number = 5;

export const courseSchema = z.object({
  id: z.uuidv7(),
  userId: z.uuid(),
  name: z.string().min(1),
});

export const createCourseSchema = courseSchema.omit({
  id: true,
  userId: true,
});

export const updateCourseSchema = createCourseSchema;

export const setMemberCoursesSchema = z.object({
  courseIds: z.array(courseSchema.shape.id),
});

export type Course = z.infer<typeof courseSchema>;

export const uploadSchema = z.object({
  id: z.uuidv7(),
  timestamp: z.iso.datetime(),
  originId: z.uuid(),
  course: z.uuidv7(),
  url: z.url(),
});

export const createUploadSchema = uploadSchema.omit({
  id: true,
  timestamp: true,
  originId: true,
  course: true,
});

export type Upload = z.infer<typeof uploadSchema>;

export const inviteSchema = z.object({
  code: z.nanoid({ length: INVITE_CODE_LENGTH }),
  group: z.uuidv7(),
  remainingUses: z.number().int().min(1),
});

export const createInviteSchema = inviteSchema.omit({
  code: true,
  group: true,
});

export type Invite = z.infer<typeof inviteSchema>;

export const groupSchema = z.object({
  id: z.uuidv7(),
  name: z.string().min(1).max(32),
  avatarUrl: z.url().nullable(),
  members: z.array(
    z.object({
      // index 0 should always be host
      userId: z.uuid(),
      courses: z.array(z.uuidv7()),
    }),
  ),
  invites: z.array(z.nanoid({ length: INVITE_CODE_LENGTH })),
});

// for invites
export const partialGroupSchema = groupSchema
  .pick({
    name: true,
  })
  .extend({
    memberCount: z.number(),
  });

export const createGroupSchema = groupSchema.omit({
  id: true,
  members: true,
  invites: true,
});

export type PartialGroup = z.infer<typeof partialGroupSchema>;
export type Group = z.infer<typeof groupSchema>;

export const userSchema = z.object({
  id: z.uuid(),
  displayName: z.string().min(1).max(16),
  introduction: z.string().max(167),
  avatarUrl: z.url().nullable(),
  groups: z.array(z.uuidv7()),
  onboarded: z.boolean(),
  joinedAt: z.iso.datetime(),
});

export const createUserSchema = userSchema
  .pick({
    displayName: true,
  })
  .extend({
    introduction: z.string().max(167).optional(),
  });

export const partialUserSchema = userSchema
  .omit({
    onboarded: true,
    groups: true,
  })
  .extend({
    partialGroups: z.array(partialGroupSchema),
  });

export type User = z.infer<typeof userSchema>;
export type PartialUser = z.infer<typeof partialUserSchema>;

export const fileUploadSchema = z.object({
  file: z.file().mime('image/webp'), // no max since checked by bodyLimit
});

// URL param things
export const userIdParamSchema = z.object({ userId: userSchema.shape.id });
export const groupIdParamSchema = z.object({ groupId: groupSchema.shape.id });
export const courseIdParamSchema = z.object({ courseId: courseSchema.shape.id });
export const groupCourseParamSchema = z.object({
  groupId: groupSchema.shape.id,
  courseId: courseSchema.shape.id,
});
export const userIdQuerySchema = z.object({ userId: userSchema.shape.id.optional() });
