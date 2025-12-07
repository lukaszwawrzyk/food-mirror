export const PROFILE_TABS = ['profile', 'security', 'settings'] as const;

export type ProfileTabId = (typeof PROFILE_TABS)[number];

export const DEFAULT_PROFILE_TAB: ProfileTabId = 'profile';

export const isProfileTabId = (value: unknown): value is ProfileTabId =>
  typeof value === 'string' && PROFILE_TABS.includes(value as ProfileTabId);
