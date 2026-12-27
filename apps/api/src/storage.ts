import type { Class, Group, Invite, Upload, User } from "@app/shared";

export interface Storage {
  createUser(user: User): Promise<User>;
  getUserById(id: string): Promise<User | null>;
  listUsers(): Promise<User[]>;

  createClass(course: Class): Promise<Class>;
  getClassById(id: string): Promise<Class | null>;
  listClasses(): Promise<Class[]>;

  createGroup(group: Group): Promise<Group>;
  getGroupById(id: string): Promise<Group | null>;
  listGroups(): Promise<Group[]>;
  addMemberToGroup(
    groupId: string,
    studentId: string,
    classIds?: string[],
  ): Promise<Group | null>;

  createInvite(invite: Invite): Promise<Invite | null>;
  getInviteByCode(code: string): Promise<Invite | null>;
  redeemInvite(code: string, studentId: string): Promise<Group | null>;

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

export const storage: Storage = {
  async createUser(user) {
    users.set(user.id, user);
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

  async createGroup(group) {
    groups.set(group.id, group);

    for (const member of group.members) {
      const user = users.get(member.student);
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

  async addMemberToGroup(groupId, studentId, classIds = []) {
    const group = groups.get(groupId);
    if (!group) return null;

    const alreadyMember = group.members.some((m) => m.student === studentId);
    if (!alreadyMember) {
      group.members.push({ student: studentId, classes: classIds });
    }

    const user = users.get(studentId);
    if (user && !user.groups.includes(groupId)) {
      user.groups.push(groupId);
    }

    return group;
  },

  async createInvite(invite) {
    const group = groups.get(invite.group);
    if (!group) return null;

    invites.set(invite.code, invite);
    group.invites.push(invite);
    return invite;
  },

  async getInviteByCode(code) {
    return invites.get(code) ?? null;
  },

  async redeemInvite(code, studentId) {
    const invite = invites.get(code);
    if (!invite || invite.remainingUses <= 0) return null;

    const group = await storage.addMemberToGroup(invite.group, studentId);
    if (!group) return null;

    invite.remainingUses -= 1;
    return group;
  },

  async createUpload(upload) {
    const group = groups.get(upload.group);
    if (!group) return null;
    if (!users.has(upload.originId) || !classes.has(upload.course)) return null;

    const isMember = group.members.some((m) => m.student === upload.originId);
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
    return uploads.filter(
      (u) => u.originId === userId && (!groupId || u.group === groupId),
    );
  },

  async listUploadsByCourse(groupId, courseId) {
    return uploads.filter((u) => u.group === groupId && u.course === courseId);
  },
};
