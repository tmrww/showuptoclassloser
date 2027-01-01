import type { Class, Group, Invite, Upload, User } from '@app/shared';
import { drizzleStorage } from './drizzleStorage.js';

export interface Storage {
  createUser(user: User): Promise<User>;
  updateUserDisplayName(id: string, displayName: string): Promise<User | null>;
  updateUserIntroduction(id: string, introduction: string): Promise<User | null>;
  updateUserAvatar(id: string, avatarUrl: string | null): Promise<User | null>;
  getUserById(id: string): Promise<User | null>;
  listUsers(): Promise<User[]>;

  createClass(course: Class): Promise<Class>;
  getClassById(id: string): Promise<Class | null>;
  listClasses(): Promise<Class[]>;
  listClassesByGroup(groupId: string): Promise<Class[]>;
  listClassesByUser(userId: string, groupId: string): Promise<Class[]>;
  addClassToMember(groupId: string, userId: string, classId: string): Promise<boolean>;

  createGroup(group: Group): Promise<Group>;
  getGroupById(id: string): Promise<Group | null>;
  listGroups(): Promise<Group[]>;
  addMemberToGroup(groupId: string, userId: string, classIds?: string[]): Promise<Group | null>;

  createInvite(invite: Invite): Promise<Invite | null>;
  getInviteByCode(code: string): Promise<Invite | null>;
  useInvite(code: string, userId: string): Promise<Group | null>;

  createUpload(upload: Upload): Promise<Upload | null>;
  listUploads(): Promise<Upload[]>;
  listUploadsByGroup(groupId: string): Promise<Upload[]>;
  listUploadsByUser(userId: string, groupId?: string): Promise<Upload[]>;
  listUploadsByCourse(groupId: string, courseId: string): Promise<Upload[]>;
}

const users = new Map<string, User>();
const classes = new Map<string, Class>();
const groups = new Map<string, Group>();
const invites = new Map<string, Invite>();
const uploads: Upload[] = [];

export const memoryStorage: Storage = {
  async createUser(user) {
    users.set(user.id, user);
    return user;
  },

  async updateUserDisplayName(id, displayName) {
    const user = users.get(id);
    if (!user) return null;
    user.displayName = displayName;
    user.onboarded = true;
    return user;
  },

  async updateUserIntroduction(id, introduction) {
    const user = users.get(id);
    if (!user) return null;
    user.introduction = introduction;
    return user;
  },

  async updateUserAvatar(id, avatarUrl) {
    const user = users.get(id);
    if (!user) return null;
    user.avatarUrl = avatarUrl;
    return user;
  },

  async getUserById(id) {
    return users.get(id) ?? null;
  },

  async listUsers() {
    return Array.from(users.values());
  },

  async createClass(course) {
    classes.set(course.id, course);
    return course;
  },

  async getClassById(id) {
    return classes.get(id) ?? null;
  },

  async listClasses() {
    return Array.from(classes.values());
  },

  async listClassesByGroup(groupId) {
    const group = groups.get(groupId);
    if (!group) return [];
    const seen = new Set<string>();
    const result: Class[] = [];
    for (const member of group.members) {
      for (const classId of member.classes) {
        if (seen.has(classId)) continue;
        seen.add(classId);
        const course = classes.get(classId);
        if (course) result.push(course);
      }
    }
    return result;
  },

  async listClassesByUser(userId, groupId) {
    const group = groups.get(groupId);
    const member = group?.members.find((m) => m.userId === userId);
    if (!member) return [];
    return member.classes.map((id) => classes.get(id)).filter((c): c is Class => c !== undefined);
  },

  async addClassToMember(groupId, userId, classId) {
    const group = groups.get(groupId);
    const member = group?.members.find((m) => m.userId === userId);
    if (!member || !classes.has(classId)) return false;
    if (!member.classes.includes(classId)) {
      member.classes.push(classId);
    }
    return true;
  },

  async createGroup(group) {
    groups.set(group.id, group);

    for (const member of group.members) {
      const user = users.get(member.userId);
      if (user && !user.groups.includes(group.id)) {
        user.groups.push(group.id);
      }
    }

    return group;
  },

  async getGroupById(id) {
    return groups.get(id) ?? null;
  },

  async listGroups() {
    return Array.from(groups.values());
  },

  async addMemberToGroup(groupId, userId, classIds = []) {
    const group = groups.get(groupId);
    if (!group) return null;

    const alreadyMember = group.members.some((m) => m.userId === userId);
    if (!alreadyMember) {
      group.members.push({ userId: userId, classes: classIds });
    }

    const user = users.get(userId);
    if (user && !user.groups.includes(groupId)) {
      user.groups.push(groupId);
    }

    return group;
  },

  async createInvite(invite) {
    const group = groups.get(invite.group);
    if (!group) return null;

    invites.set(invite.code, invite);
    group.invites.push(invite.code);
    return invite;
  },

  async getInviteByCode(code) {
    return invites.get(code) ?? null;
  },

  async useInvite(code, userId) {
    const invite = invites.get(code);
    if (!invite || invite.remainingUses <= 0) return null;

    const group = await memoryStorage.addMemberToGroup(invite.group, userId);
    if (!group) return null;

    invite.remainingUses -= 1;
    if (invite.remainingUses <= 0) invites.delete(code);
    return group;
  },

  async createUpload(upload) {
    const group = groups.get(upload.group);
    if (!group) return null;
    if (!users.has(upload.originId) || !classes.has(upload.course)) return null;

    const isMember = group.members.some((m) => m.userId === upload.originId);
    if (!isMember) return null;

    uploads.push(upload);
    return upload;
  },

  async listUploads() {
    return [...uploads];
  },

  async listUploadsByGroup(groupId) {
    return uploads.filter((u) => u.group === groupId);
  },

  async listUploadsByUser(userId, groupId) {
    return uploads.filter((u) => u.originId === userId && (!groupId || u.group === groupId));
  },

  async listUploadsByCourse(groupId, courseId) {
    return uploads.filter((u) => u.group === groupId && u.course === courseId);
  },
};

export const storage: Storage = process.env.DATABASE_URL ? drizzleStorage : memoryStorage;
