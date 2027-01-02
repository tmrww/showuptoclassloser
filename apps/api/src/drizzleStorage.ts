import { and, asc, desc, eq, gt, inArray, lt, sql } from 'drizzle-orm';
import type { Group, Upload, User } from '@app/shared';
import { db } from './db/index.js';
import {
  courses,
  groupMemberCourses,
  groupMembers,
  groups,
  invites,
  uploads,
  users,
} from './db/schema.js';
import type { Storage } from './storage.js';

function mapUploadRow(row: typeof uploads.$inferSelect): Upload {
  return {
    id: row.id,
    timestamp: row.timestamp.toISOString(),
    originId: row.originId,
    course: row.courseId,
    url: row.url,
  };
}

async function hydrateGroups(groupRows: (typeof groups.$inferSelect)[]): Promise<Group[]> {
  if (groupRows.length === 0) return [];
  const groupIds = groupRows.map((g) => g.id);

  const [memberRows, memberCourseRows, inviteRows] = await Promise.all([
    db
      .select()
      .from(groupMembers)
      .where(inArray(groupMembers.groupId, groupIds))
      .orderBy(desc(groupMembers.isHost), asc(groupMembers.joinedAt)),
    db.select().from(groupMemberCourses).where(inArray(groupMemberCourses.groupId, groupIds)),
    db.select().from(invites).where(inArray(invites.groupId, groupIds)),
  ]);

  const courseMap = new Map<string, string[]>();
  for (const row of memberCourseRows) {
    const key = `${row.groupId}:${row.userId}`;
    const list = courseMap.get(key) ?? [];
    list.push(row.courseId);
    courseMap.set(key, list);
  }

  const membersByGroup = new Map<string, Group['members']>();
  const hostByGroup = new Map<string, string>();
  for (const m of memberRows) {
    if (m.isHost) hostByGroup.set(m.groupId, m.userId);
    const list = membersByGroup.get(m.groupId) ?? [];
    list.push({
      userId: m.userId,
      courses: courseMap.get(`${m.groupId}:${m.userId}`) ?? [],
    });
    membersByGroup.set(m.groupId, list);
  }

  const invitesByGroup = new Map<string, string[]>();
  for (const inv of inviteRows) {
    if (inv.remainingUses <= 0) continue;
    const list = invitesByGroup.get(inv.groupId) ?? [];
    list.push(inv.code);
    invitesByGroup.set(inv.groupId, list);
  }

  return groupRows.map((g) => ({
    id: g.id,
    name: g.name,
    avatarUrl: g.avatarUrl,
    hostId: hostByGroup.get(g.id) ?? '',
    members: membersByGroup.get(g.id) ?? [],
    invites: invitesByGroup.get(g.id) ?? [],
  }));
}

async function updateUserFields(
  id: string,
  patch: Partial<
    Pick<typeof users.$inferInsert, 'displayName' | 'introduction' | 'avatarUrl' | 'onboarded'>
  >,
): Promise<User | null> {
  const [updated] = await db.update(users).set(patch).where(eq(users.id, id)).returning();
  if (!updated) return null;

  const memberships = await db
    .select({ groupId: groupMembers.groupId })
    .from(groupMembers)
    .where(eq(groupMembers.userId, id));

  return {
    id: updated.id,
    displayName: updated.displayName,
    introduction: updated.introduction,
    avatarUrl: updated.avatarUrl,
    groups: memberships.map((m) => m.groupId),
    onboarded: updated.onboarded,
    joinedAt: updated.joinedAt.toISOString(),
  };
}

async function updateGroupFields(
  id: string,
  patch: Partial<Pick<typeof groups.$inferInsert, 'name' | 'avatarUrl'>>,
): Promise<Group | null> {
  const [updated] = await db.update(groups).set(patch).where(eq(groups.id, id)).returning();
  if (!updated) return null;
  const [hydrated] = await hydrateGroups([updated]);
  return hydrated ?? null;
}

export const drizzleStorage: Storage = {
  async createUser(user) {
    await db.insert(users).values({
      id: user.id,
      displayName: user.displayName,
      introduction: user.introduction,
      avatarUrl: user.avatarUrl,
      onboarded: user.onboarded,
      joinedAt: new Date(user.joinedAt),
    });
    return user;
  },

  async updateUserDisplayName(id, displayName) {
    return updateUserFields(id, { displayName, onboarded: true });
  },

  async updateUserIntroduction(id, introduction) {
    return updateUserFields(id, { introduction });
  },

  async updateUserAvatar(id, avatarUrl) {
    return updateUserFields(id, { avatarUrl });
  },

  async getUserById(id) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    if (!user) return null;

    const memberships = await db
      .select({ groupId: groupMembers.groupId })
      .from(groupMembers)
      .where(eq(groupMembers.userId, id));

    return {
      id: user.id,
      displayName: user.displayName,
      introduction: user.introduction,
      avatarUrl: user.avatarUrl,
      groups: memberships.map((m) => m.groupId),
      onboarded: user.onboarded,
      joinedAt: user.joinedAt.toISOString(),
    };
  },

  async listUsers() {
    const [userRows, membershipRows] = await Promise.all([
      db.select().from(users),
      db.select().from(groupMembers),
    ]);

    const groupsByUser = new Map<string, string[]>();
    for (const m of membershipRows) {
      const list = groupsByUser.get(m.userId) ?? [];
      list.push(m.groupId);
      groupsByUser.set(m.userId, list);
    }

    return userRows.map((u) => ({
      id: u.id,
      displayName: u.displayName,
      introduction: u.introduction,
      avatarUrl: u.avatarUrl,
      groups: groupsByUser.get(u.id) ?? [],
      onboarded: u.onboarded,
      joinedAt: u.joinedAt.toISOString(),
    }));
  },

  async createCourse(course) {
    await db.insert(courses).values(course);
    return course;
  },

  async updateCourse(courseId, userId, data) {
    const [updated] = await db
      .update(courses)
      .set({ name: data.name })
      .where(and(eq(courses.id, courseId), eq(courses.userId, userId)))
      .returning();
    return updated ?? null;
  },

  async deleteCourse(courseId, userId) {
    // explicit deletes so this doesn't depend on FK cascades being set up in Supabase
    return db.transaction(async (tx) => {
      const [owned] = await tx
        .select({ id: courses.id })
        .from(courses)
        .where(and(eq(courses.id, courseId), eq(courses.userId, userId)));
      if (!owned) return null;

      const deletedUploads = await tx
        .delete(uploads)
        .where(eq(uploads.courseId, courseId))
        .returning({ url: uploads.url });
      await tx.delete(groupMemberCourses).where(eq(groupMemberCourses.courseId, courseId));
      await tx.delete(courses).where(eq(courses.id, courseId));
      return deletedUploads.map((u) => u.url);
    });
  },

  async getCourseById(id) {
    const [course] = await db.select().from(courses).where(eq(courses.id, id));
    return course ?? null;
  },

  async listCourses() {
    return db.select().from(courses);
  },

  async listCoursesByOwner(userId) {
    return db.select().from(courses).where(eq(courses.userId, userId));
  },

  async listCoursesByGroup(groupId) {
    const rows = await db
      .selectDistinct({ id: courses.id, userId: courses.userId, name: courses.name })
      .from(groupMemberCourses)
      .innerJoin(courses, eq(groupMemberCourses.courseId, courses.id))
      .where(eq(groupMemberCourses.groupId, groupId));
    return rows;
  },

  async listCoursesByUser(userId, groupId) {
    const rows = await db
      .select({ id: courses.id, userId: courses.userId, name: courses.name })
      .from(groupMemberCourses)
      .innerJoin(courses, eq(groupMemberCourses.courseId, courses.id))
      .where(and(eq(groupMemberCourses.groupId, groupId), eq(groupMemberCourses.userId, userId)));
    return rows;
  },

  async setMemberCourses(groupId, userId, courseIds) {
    const [member] = await db
      .select()
      .from(groupMembers)
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
    if (!member) return null;

    const uniqueIds = Array.from(new Set(courseIds));
    let ownedCourses: (typeof courses.$inferSelect)[] = [];
    if (uniqueIds.length > 0) {
      ownedCourses = await db
        .select()
        .from(courses)
        .where(and(inArray(courses.id, uniqueIds), eq(courses.userId, userId)));
      if (ownedCourses.length !== uniqueIds.length) return null;
    }

    await db.transaction(async (tx) => {
      await tx
        .delete(groupMemberCourses)
        .where(and(eq(groupMemberCourses.groupId, groupId), eq(groupMemberCourses.userId, userId)));

      if (uniqueIds.length > 0) {
        await tx
          .insert(groupMemberCourses)
          .values(uniqueIds.map((courseId) => ({ groupId, userId, courseId })));
      }
    });

    return ownedCourses;
  },

  async createGroup(group) {
    await db.transaction(async (tx) => {
      await tx.insert(groups).values({
        id: group.id,
        name: group.name,
        avatarUrl: group.avatarUrl,
      });

      if (group.members.length > 0) {
        await tx.insert(groupMembers).values(
          group.members.map((m) => ({
            groupId: group.id,
            userId: m.userId,
            isHost: m.userId === group.hostId,
          })),
        );

        const memberCourses = group.members.flatMap((m) =>
          m.courses.map((courseId) => ({
            groupId: group.id,
            userId: m.userId,
            courseId,
          })),
        );
        if (memberCourses.length > 0) {
          await tx.insert(groupMemberCourses).values(memberCourses);
        }
      }
    });

    return group;
  },

  async updateGroupName(id, name) {
    return updateGroupFields(id, { name });
  },

  async updateGroupAvatar(id, avatarUrl) {
    return updateGroupFields(id, { avatarUrl });
  },

  async transferHost(groupId, newHostId) {
    const ok = await db.transaction(async (tx) => {
      const [target] = await tx
        .select({ userId: groupMembers.userId })
        .from(groupMembers)
        .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, newHostId)));
      if (!target) return false;

      // clear first so the one-host unique index never sees two hosts
      await tx
        .update(groupMembers)
        .set({ isHost: false })
        .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.isHost, true)));
      await tx
        .update(groupMembers)
        .set({ isHost: true })
        .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, newHostId)));
      return true;
    });
    return ok ? drizzleStorage.getGroupById(groupId) : null;
  },

  async getGroupById(id) {
    const [group] = await db.select().from(groups).where(eq(groups.id, id));
    if (!group) return null;
    const [hydrated] = await hydrateGroups([group]);
    return hydrated ?? null;
  },

  async getGroupsByIds(ids) {
    if (ids.length === 0) return [];
    const groupRows = await db.select().from(groups).where(inArray(groups.id, ids));
    return hydrateGroups(groupRows);
  },

  async listGroupMembers(groupId) {
    const rows = await db
      .select({
        userId: groupMembers.userId,
        displayName: users.displayName,
        avatarUrl: users.avatarUrl,
        isHost: groupMembers.isHost,
        joinedAt: groupMembers.joinedAt,
      })
      .from(groupMembers)
      .innerJoin(users, eq(users.id, groupMembers.userId))
      .where(eq(groupMembers.groupId, groupId))
      .orderBy(desc(groupMembers.isHost), asc(groupMembers.joinedAt));
    return rows.map((r) => ({ ...r, joinedAt: r.joinedAt.toISOString() }));
  },

  async listGroups() {
    const groupRows = await db.select().from(groups);
    return hydrateGroups(groupRows);
  },

  async addMemberToGroup(groupId, userId, courseIds = []) {
    const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
    if (!group) return null;

    await db.transaction(async (tx) => {
      await tx
        .insert(groupMembers)
        .values({ groupId, userId, isHost: false })
        .onConflictDoNothing();

      if (courseIds.length > 0) {
        await tx
          .insert(groupMemberCourses)
          .values(courseIds.map((courseId) => ({ groupId, userId, courseId })))
          .onConflictDoNothing();
      }
    });

    return drizzleStorage.getGroupById(groupId);
  },

  async removeMember(groupId, userId) {
    // isHost = false guard: the host can never be removed this way (group_member_courses cascades)
    const removed = await db
      .delete(groupMembers)
      .where(
        and(
          eq(groupMembers.groupId, groupId),
          eq(groupMembers.userId, userId),
          eq(groupMembers.isHost, false),
        ),
      )
      .returning({ userId: groupMembers.userId });
    return removed.length > 0;
  },

  async deleteGroup(groupId) {
    // explicit deletes so this doesn't depend on FK cascades being set up in Supabase
    return db.transaction(async (tx) => {
      await tx.delete(groupMemberCourses).where(eq(groupMemberCourses.groupId, groupId));
      await tx.delete(groupMembers).where(eq(groupMembers.groupId, groupId));
      await tx.delete(invites).where(eq(invites.groupId, groupId));
      const deleted = await tx
        .delete(groups)
        .where(eq(groups.id, groupId))
        .returning({ id: groups.id });
      return deleted.length > 0;
    });
  },

  async createInvite(invite) {
    const [group] = await db.select().from(groups).where(eq(groups.id, invite.group));
    if (!group) return null;

    await db.insert(invites).values({
      code: invite.code,
      groupId: invite.group,
      remainingUses: invite.remainingUses,
    });
    return invite;
  },

  async getInviteByCode(code) {
    const [inv] = await db.select().from(invites).where(eq(invites.code, code));
    if (!inv) return null;
    return {
      code: inv.code,
      group: inv.groupId,
      remainingUses: inv.remainingUses,
    };
  },

  async useInvite(code, userId) {
    const groupId = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(invites)
        .set({ remainingUses: sql`${invites.remainingUses} - 1` })
        .where(and(eq(invites.code, code), gt(invites.remainingUses, 0)))
        .returning();

      if (!updated) return null;

      await tx
        .insert(groupMembers)
        .values({ groupId: updated.groupId, userId, isHost: false })
        .onConflictDoNothing();

      if (updated.remainingUses <= 0) {
        await tx.delete(invites).where(eq(invites.code, code));
      }

      return updated.groupId;
    });

    if (!groupId) return null;
    return drizzleStorage.getGroupById(groupId);
  },

  async createUpload(upload) {
    const [course] = await db
      .select()
      .from(courses)
      .where(and(eq(courses.id, upload.course), eq(courses.userId, upload.originId)));
    if (!course) return null;

    const [inserted] = await db
      .insert(uploads)
      .values({
        id: upload.id,
        originId: upload.originId,
        courseId: upload.course,
        url: upload.url,
      })
      .returning();

    return inserted ? mapUploadRow(inserted) : null;
  },

  async listUploads() {
    const rows = await db.select().from(uploads);
    return rows.map(mapUploadRow);
  },

  async listUploadsByGroup(groupId, { userId, before, limit }) {
    const rows = await db
      .select({ upload: uploads })
      .from(uploads)
      .innerJoin(
        groupMemberCourses,
        and(
          eq(groupMemberCourses.groupId, groupId),
          eq(groupMemberCourses.userId, uploads.originId),
          eq(groupMemberCourses.courseId, uploads.courseId),
        ),
      )
      .where(
        and(
          userId ? eq(uploads.originId, userId) : undefined,
          before ? lt(uploads.id, before) : undefined,
        ),
      )
      .orderBy(desc(uploads.id))
      .limit(limit + 1); // one extra row tells us whether another page exists

    const page = rows.slice(0, limit).map((r) => mapUploadRow(r.upload));
    return {
      uploads: page,
      nextCursor: rows.length > limit ? page[page.length - 1].id : null,
    };
  },

  async listUploadsByUser(userId, groupId) {
    if (!groupId) {
      const rows = await db.select().from(uploads).where(eq(uploads.originId, userId));
      return rows.map(mapUploadRow);
    }

    const rows = await db
      .select({ upload: uploads })
      .from(uploads)
      .innerJoin(
        groupMemberCourses,
        and(
          eq(groupMemberCourses.groupId, groupId),
          eq(groupMemberCourses.userId, uploads.originId),
          eq(groupMemberCourses.courseId, uploads.courseId),
        ),
      )
      .where(eq(uploads.originId, userId));
    return rows.map((r) => mapUploadRow(r.upload));
  },

  async listUploadsByCourse(courseId) {
    const rows = await db.select().from(uploads).where(eq(uploads.courseId, courseId));
    return rows.map(mapUploadRow);
  },
};
