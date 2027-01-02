import type { PartialGroup, PartialUser } from '@app/shared';

export interface MockGroupItem extends PartialGroup {
  id: string;
}

// PartialUser is exactly what GET /users/:userId returns; groupIds is mock-only for linking
export interface MockUserProfile extends PartialUser {
  groupIds: string[];
}

export const MOCK_GROUPS: MockGroupItem[] = [
  { id: '0195a000-0000-7000-8000-000000000101', name: '8AM Lecture Survivors', memberCount: 6 },
  { id: '0195a000-0000-7000-8000-000000000102', name: 'CS 101 Attendance Pact', memberCount: 9 },
  { id: '0195a000-0000-7000-8000-000000000103', name: 'No Skip Fall Semester', memberCount: 4 },
  { id: '0195a000-0000-7000-8000-000000000104', name: 'Organic Chem Grinders', memberCount: 7 },
  { id: '0195a000-0000-7000-8000-000000000105', name: 'Calc III Front Row', memberCount: 5 },
  { id: '0195a000-0000-7000-8000-000000000106', name: 'Coffee Before Class', memberCount: 11 },
  { id: '0195a000-0000-7000-8000-000000000107', name: 'Physics Lab Regulars', memberCount: 8 },
  { id: '0195a000-0000-7000-8000-000000000108', name: 'Hallway Sprint Club', memberCount: 3 },
];

const groupsById = new Map(MOCK_GROUPS.map((group) => [group.id, group]));

function pickPartialGroups(ids: string[]): PartialGroup[] {
  return ids
    .map((id) => groupsById.get(id))
    .filter((group): group is MockGroupItem => group !== undefined)
    .map(({ name, memberCount }) => ({ name, memberCount }));
}

export const CURRENT_USER_PROFILE: MockUserProfile = {
  id: '0195a000-0000-7000-8000-000000000001',
  displayName: 'DISPLAY NAME',
  avatarUrl: null,
  joinedAt: '2026-08-24T17:00:00.000Z',
  introduction: 'The quick brown fox jumps over the lazy dog.',
  groupIds: MOCK_GROUPS.slice(0, 6).map((g) => g.id),
  partialGroups: pickPartialGroups(MOCK_GROUPS.slice(0, 6).map((g) => g.id)),
};

export const MOCK_USERS: MockUserProfile[] = [
  CURRENT_USER_PROFILE,
  {
    id: '0195a000-0000-7000-8000-000000000002',
    displayName: 'Alex Chen',
    avatarUrl: null,
    joinedAt: '2026-09-02T17:00:00.000Z',
    introduction: 'The quick brown fox jumps over the lazy dog.',
    groupIds: [
      '0195a000-0000-7000-8000-000000000101',
      '0195a000-0000-7000-8000-000000000102',
      '0195a000-0000-7000-8000-000000000106',
    ],
    partialGroups: pickPartialGroups([
      '0195a000-0000-7000-8000-000000000101',
      '0195a000-0000-7000-8000-000000000102',
      '0195a000-0000-7000-8000-000000000106',
    ]),
  },
  {
    id: '0195a000-0000-7000-8000-000000000003',
    displayName: 'Maya Patel',
    avatarUrl: null,
    joinedAt: '2026-09-02T17:00:00.000Z',
    introduction: 'The quick brown fox jumps over the lazy dog.',
    groupIds: [
      '0195a000-0000-7000-8000-000000000102',
      '0195a000-0000-7000-8000-000000000104',
      '0195a000-0000-7000-8000-000000000105',
      '0195a000-0000-7000-8000-000000000107',
    ],
    partialGroups: pickPartialGroups([
      '0195a000-0000-7000-8000-000000000102',
      '0195a000-0000-7000-8000-000000000104',
      '0195a000-0000-7000-8000-000000000105',
      '0195a000-0000-7000-8000-000000000107',
    ]),
  },
  {
    id: '0195a000-0000-7000-8000-000000000004',
    displayName: 'Jordan Kim',
    avatarUrl: null,
    joinedAt: '2026-10-05T17:00:00.000Z',
    introduction: 'The quick brown fox jumps over the lazy dog.',
    groupIds: ['0195a000-0000-7000-8000-000000000103', '0195a000-0000-7000-8000-000000000108'],
    partialGroups: pickPartialGroups([
      '0195a000-0000-7000-8000-000000000103',
      '0195a000-0000-7000-8000-000000000108',
    ]),
  },
  {
    id: '0195a000-0000-7000-8000-000000000005',
    displayName: 'Sam Rivera',
    avatarUrl: null,
    joinedAt: '2026-10-05T17:00:00.000Z',
    introduction: 'The quick brown fox jumps over the lazy dog.',
    groupIds: [
      '0195a000-0000-7000-8000-000000000101',
      '0195a000-0000-7000-8000-000000000105',
      '0195a000-0000-7000-8000-000000000106',
    ],
    partialGroups: pickPartialGroups([
      '0195a000-0000-7000-8000-000000000101',
      '0195a000-0000-7000-8000-000000000105',
      '0195a000-0000-7000-8000-000000000106',
    ]),
  },
];

export function getMockUserById(id?: string): MockUserProfile {
  if (!id) return CURRENT_USER_PROFILE;
  return (
    MOCK_USERS.find((user) => user.id === id) ?? {
      ...CURRENT_USER_PROFILE,
      id,
    }
  );
}

export function getMockGroupById(id?: string): MockGroupItem | undefined {
  if (!id) return undefined;
  return groupsById.get(id);
}

export function getMockGroupIdByName(name: string): string | undefined {
  return MOCK_GROUPS.find((group) => group.name === name)?.id;
}
