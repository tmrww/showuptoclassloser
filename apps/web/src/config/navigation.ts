import type { LucideIcon } from 'lucide-react';
import { Search, Settings, User, Users } from 'lucide-react';

export interface SidebarTab {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
}

export const SIDEBAR_TABS: SidebarTab[] = [
  {
    id: 'profile',
    label: 'Profile',
    to: '/users/me',
    icon: User,
    end: true,
  },
  {
    id: 'user-search',
    label: 'User Search',
    to: '/users/search',
    icon: Search,
    end: true,
  },
  {
    id: 'groups',
    label: 'Groups',
    to: '/groups',
    icon: Users,
  },
  {
    id: 'settings',
    label: 'Settings',
    to: '/settings',
    icon: Settings,
    end: true,
  },
];
