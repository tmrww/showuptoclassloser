import { and, asc, desc, eq, gt, inArray, sql } from 'drizzle-orm';
import type { Group, Upload, User } from '@app/shared';
import { db } from './db/index.js';
import {
  classes,
  groupMemberClasses,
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
    group: row.groupId,
    course: row.courseId,
    url: row.url,
  };
}

async function hydrateGroups(groupRows: (typeof groups.$inferSelect)[]): Promise<Group[]> {
  if (groupRows.length === 0) return [];
  const groupIds = groupRows.map((g) => g.id);

  const [memberRows, memberClassRows, inviteRows] = await Promise.all([
    db
      .select()
      .from(groupMembers)
      .where(inArray(groupMembers.groupId, groupIds))
      .orderBy(desc(groupMembers.isHost), asc(groupMembers.joinedAt)),
    db.select().from(groupMemberClasses).where(inArray(groupMemberClasses.groupId, groupIds)),
    db.select().from(invites).where(inArray(invites.groupId, groupIds)),
  ]);

  const classMap = new Map<string, string[]>();
  for (const row of memberClassRows) {
    const key = `${row.groupId}:${row.userId}`;
    const list = classMap.get(key) ?? [];
    list.push(row.classId);
    classMap.set(key, list);
  }

  const membersByGroup = new Map<string, Group['members']>();
  for (const m of memberRows) {
    const list = membersByGroup.get(m.groupId) ?? [];
    list.push({
      userId: m.userId,
      classes: classMap.get(`${m.groupId}:${m.userId}`) ?? [],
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
    members: membersByGroup.get(g.id) ?? [],
    invites: invitesByGroup.get(g.id) ?? [],
  }));
}

async function updateUserFields(
  id: string,
  patch: Partial<Pick<typeof users.$inferInsert, 'displayName' | 'introduction' | 'avatarUrl' | 'onboarded'>>,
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

  async createClass(course) {
    await db.insert(classes).values(course);
    return course;
  },

  async getClassById(id) {
    const [course] = await db.select().from(classes).where(eq(classes.id, id));
    return course ?? null;
  },

  async listClasses() {
    return db.select().from(classes);
  },

  async listClassesByGroup(groupId) {
    const rows = await db
      .selectDistinct({ id: classes.id, name: classes.name })
      .from(groupMemberClasses)
      .innerJoin(classes, eq(groupMemberClasses.classId, classes.id))
      .where(eq(groupMemberClasses.groupId, groupId));
    return rows;
  },

  async listClassesByUser(userId, groupId) {
    const rows = await db
      .select({ id: classes.id, name: classes.name })
      .from(groupMemberClasses)
      .innerJoin(classes, eq(groupMemberClasses.classId, classes.id))
      .where(
        and(eq(groupMemberClasses.groupId, groupId), eq(groupMemberClasses.userId, userId)),
      );
    return rows;
  },

  async addClassToMember(groupId, userId, classId) {
    const [member] = await db
      .select()
      .from(groupMembers)
      .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.userId, userId)));
    if (!member) return false;

    const [course] = await db.select().from(classes).where(eq(classes.id, classId));
    if (!course) return false;

    await db
      .insert(groupMemberClasses)
      .values({ groupId, userId, classId })
      .onConflictDoNothing();
    return true;
  },

  async createGroup(group) {
    await db.transaction(async (tx) => {
      await tx.insert(groups).values({ id: group.id, name: group.name });

      if (group.members.length > 0) {
        await tx.insert(groupMembers).values(
          group.members.map((m, idx) => ({
            groupId: group.id,
            userId: m.userId,
            isHost: idx === 0,
          })),
        );

        const memberClasses = group.members.flatMap((m) =>
          m.classes.map((classId) => ({
            groupId: group.id,
            userId: m.userId,
            classId,
          })),
        );
        if (memberClasses.length > 0) {
          await tx.insert(groupMemberClasses).values(memberClasses);
        }
      }
    });

    return group;
  },

  async getGroupById(id) {
    const [group] = await db.select().from(groups).where(eq(groups.id, id));
    if (!group) return null;
    const [hydrated] = await hydrateGroups([group]);
    return hydrated ?? null;
  },

  async listGroups() {
    const groupRows = await db.select().from(groups);
    return hydrateGroups(groupRows);
  },

  async addMemberToGroup(groupId, userId, classIds = []) {
    const [group] = await db.select().from(groups).where(eq(groups.id, groupId));
    if (!group) return null;

    await db.transaction(async (tx) => {
      await tx
        .insert(groupMembers)
        .values({ groupId, userId, isHost: false })
        .onConflictDoNothing();

      if (classIds.length > 0) {
        await tx
          .insert(groupMemberClasses)
          .values(classIds.map((classId) => ({ groupId, userId, classId })))
          .onConflictDoNothing();
      }
    });

    return drizzleStorage.getGroupById(groupId);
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
    const [membership] = await db
      .select()
      .from(groupMembers)
      .where(and(eq(groupMembers.groupId, upload.group), eq(groupMembers.userId, upload.originId)));
    if (!membership) return null;

    const [course] = await db.select().from(classes).where(eq(classes.id, upload.course));
    if (!course) return null;

    const [inserted] = await db
      .insert(uploads)
      .values({
        id: upload.id,
        timestamp: new Date(upload.timestamp),
        originId: upload.originId,
        groupId: upload.group,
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

  async listUploadsByGroup(groupId) {
    const rows = await db.select().from(uploads).where(eq(uploads.groupId, groupId));
    return rows.map(mapUploadRow);
  },

  async listUploadsByUser(userId, groupId) {
    const condition = groupId
      ? and(eq(uploads.originId, userId), eq(uploads.groupId, groupId))
      : eq(uploads.originId, userId);
    const rows = await db.select().from(uploads).where(condition);
    return rows.map(mapUploadRow);
  },

  async listUploadsByCourse(groupId, courseId) {
    const rows = await db
      .select()
      .from(uploads)
      .where(and(eq(uploads.groupId, groupId), eq(uploads.courseId, courseId)));
    return rows.map(mapUploadRow);
  },
};
