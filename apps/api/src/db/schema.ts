import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const users = pgTable('users', {
  id: uuid('id').primaryKey(),
  displayName: varchar('display_name', { length: 16 }).notNull().default('Guest'),
  introduction: text('introduction').notNull().default('User has not set an introduction'),
  avatarUrl: text('avatar_url'),
  onboarded: boolean('onboarded').notNull().default(false),
  joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
});

export const courses = pgTable('courses', {
  id: uuid('id').primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
});

export const groups = pgTable('groups', {
  id: uuid('id').primaryKey(),
  name: varchar('name', { length: 32 }).notNull(),
  avatarUrl: text('avatar_url'),
});

export const groupMembers = pgTable(
  'group_members',
  {
    groupId: uuid('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    isHost: boolean('is_host').notNull().default(false),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.userId] }),
    // at most one host per group
    uniqueIndex('group_members_one_host_idx')
      .on(table.groupId)
      .where(sql`${table.isHost}`),
  ],
);

export const groupMemberCourses = pgTable(
  'group_member_courses',
  {
    groupId: uuid('group_id').notNull(),
    userId: uuid('user_id').notNull(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.groupId, table.userId, table.courseId] }),
    foreignKey({
      columns: [table.groupId, table.userId],
      foreignColumns: [groupMembers.groupId, groupMembers.userId],
      name: 'group_member_courses_member_fk',
    }).onDelete('cascade'),
  ],
);

export const invites = pgTable(
  'invites',
  {
    code: varchar('code', { length: 5 }).primaryKey(),
    groupId: uuid('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),
    remainingUses: integer('remaining_uses').notNull(),
  },
  (table) => [check('invites_remaining_uses_check', sql`${table.remainingUses} >= 0`)],
);

export const uploads = pgTable(
  'uploads',
  {
    id: uuid('id').primaryKey(),
    timestamp: timestamp('timestamp', { withTimezone: true }).notNull().defaultNow(),
    originId: uuid('origin_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
  },
  // feed query joins on (origin_id, course_id) and pages by id desc
  (table) => [index('uploads_origin_course_id_idx').on(table.originId, table.courseId, table.id)],
);
