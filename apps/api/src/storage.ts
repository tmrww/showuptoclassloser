import type { Course, Group, Invite, Upload, User } from '@app/shared';
import { drizzleStorage } from './drizzleStorage.js';

export interface Storage {
  createUser(user: User): Promise<User>;
  updateUserDisplayName(id: string, displayName: string): Promise<User | null>;
  updateUserIntroduction(id: string, introduction: string): Promise<User | null>;
  updateUserAvatar(id: string, avatarUrl: string | null): Promise<User | null>;
  getUserById(id: string): Promise<User | null>;
  listUsers(): Promise<User[]>;

  createCourse(course: Course): Promise<Course>;
  updateCourse(courseId: string, userId: string, data: { name: string }): Promise<Course | null>;
  deleteCourse(courseId: string, userId: string): Promise<boolean>;
  getCourseById(id: string): Promise<Course | null>;
  listCourses(): Promise<Course[]>;
  listCoursesByOwner(userId: string): Promise<Course[]>;
  listCoursesByGroup(groupId: string): Promise<Course[]>;
  listCoursesByUser(userId: string, groupId: string): Promise<Course[]>;
  setMemberCourses(groupId: string, userId: string, courseIds: string[]): Promise<Course[] | null>;

  createGroup(group: Group): Promise<Group>;
  updateGroupName(id: string, name: string): Promise<Group | null>;
  updateGroupAvatar(id: string, avatarUrl: string | null): Promise<Group | null>;
  getGroupById(id: string): Promise<Group | null>;
  getGroupsByIds(ids: string[]): Promise<Group[]>;
  listGroups(): Promise<Group[]>;
  addMemberToGroup(groupId: string, userId: string, courseIds?: string[]): Promise<Group | null>;

  createInvite(invite: Invite): Promise<Invite | null>;
  getInviteByCode(code: string): Promise<Invite | null>;
  useInvite(code: string, userId: string): Promise<Group | null>;

  createUpload(upload: Omit<Upload, 'timestamp'>): Promise<Upload | null>;
  listUploads(): Promise<Upload[]>;
  listUploadsByGroup(groupId: string): Promise<Upload[]>;
  listUploadsByUser(userId: string, groupId?: string): Promise<Upload[]>;
  listUploadsByCourse(courseId: string): Promise<Upload[]>;
}

const users = new Map<string, User>();
const courses = new Map<string, Course>();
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

  async createCourse(course) {
    courses.set(course.id, course);
    return course;
  },

  async updateCourse(courseId, userId, data) {
    const course = courses.get(courseId);
    if (!course || course.userId !== userId) return null;
    course.name = data.name;
    return course;
  },

  async deleteCourse(courseId, userId) {
    const course = courses.get(courseId);
    if (!course || course.userId !== userId) return false;
    courses.delete(courseId);
    for (const group of groups.values()) {
      for (const member of group.members) {
        member.courses = member.courses.filter((id) => id !== courseId);
      }
    }
    for (let i = uploads.length - 1; i >= 0; i--) {
      if (uploads[i].course === courseId) uploads.splice(i, 1);
    }
    return true;
  },

  async getCourseById(id) {
    return courses.get(id) ?? null;
  },

  async listCourses() {
    return Array.from(courses.values());
  },

  async listCoursesByOwner(userId) {
    return Array.from(courses.values()).filter((c) => c.userId === userId);
  },

  async listCoursesByGroup(groupId) {
    const group = groups.get(groupId);
    if (!group) return [];
    const seen = new Set<string>();
    const result: Course[] = [];
    for (const member of group.members) {
      for (const courseId of member.courses) {
        if (seen.has(courseId)) continue;
        seen.add(courseId);
        const course = courses.get(courseId);
        if (course) result.push(course);
      }
    }
    return result;
  },

  async listCoursesByUser(userId, groupId) {
    const group = groups.get(groupId);
    const member = group?.members.find((m) => m.userId === userId);
    if (!member) return [];
    return member.courses.map((id) => courses.get(id)).filter((c): c is Course => c !== undefined);
  },

  async setMemberCourses(groupId, userId, courseIds) {
    const group = groups.get(groupId);
    const member = group?.members.find((m) => m.userId === userId);
    if (!member) return null;

    const uniqueIds = Array.from(new Set(courseIds));
    const resolved: Course[] = [];
    for (const id of uniqueIds) {
      const course = courses.get(id);
      if (!course || course.userId !== userId) return null;
      resolved.push(course);
    }

    member.courses = uniqueIds;
    return resolved;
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

  async updateGroupName(id, name) {
    const group = groups.get(id);
    if (!group) return null;
    group.name = name;
    return group;
  },

  async updateGroupAvatar(id, avatarUrl) {
    const group = groups.get(id);
    if (!group) return null;
    group.avatarUrl = avatarUrl;
    return group;
  },

  async getGroupById(id) {
    return groups.get(id) ?? null;
  },

  async getGroupsByIds(ids) {
    return ids.map((id) => groups.get(id)).filter((g): g is Group => g !== undefined);
  },

  async listGroups() {
    return Array.from(groups.values());
  },

  async addMemberToGroup(groupId, userId, courseIds = []) {
    const group = groups.get(groupId);
    if (!group) return null;

    const alreadyMember = group.members.some((m) => m.userId === userId);
    if (!alreadyMember) {
      group.members.push({ userId: userId, courses: courseIds });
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
    const course = courses.get(upload.course);
    if (!course || course.userId !== upload.originId) return null;

    const timed = { ...upload, timestamp: new Date().toISOString() };
    uploads.push(timed);
    return timed;
  },

  async listUploads() {
    return [...uploads];
  },

  async listUploadsByGroup(groupId) {
    const group = groups.get(groupId);
    if (!group) return [];
    return uploads.filter((u) =>
      group.members.some((m) => m.userId === u.originId && m.courses.includes(u.course)),
    );
  },

  async listUploadsByUser(userId, groupId) {
    if (!groupId) {
      return uploads.filter((u) => u.originId === userId);
    }
    const group = groups.get(groupId);
    const member = group?.members.find((m) => m.userId === userId);
    if (!member) return [];
    return uploads.filter((u) => u.originId === userId && member.courses.includes(u.course));
  },

  async listUploadsByCourse(courseId) {
    return uploads.filter((u) => u.course === courseId);
  },
};

export const storage: Storage = process.env.DATABASE_URL ? drizzleStorage : memoryStorage;
