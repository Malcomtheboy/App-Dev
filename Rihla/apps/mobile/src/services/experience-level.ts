import AsyncStorage from '@react-native-async-storage/async-storage';

import { userStorage } from './user-storage';

export type ExperienceLevel = 'new' | 'beginner' | 'advanced';

// Saved per account.
export const LEVEL_KEY = 'rihla:experienceLevel';

// Onboarding runs before anyone has signed in, so its choice is parked here (a
// device-level key) and handed to the first account that loads its level.
export const PENDING_LEVEL_KEY = 'rihla:pendingExperienceLevel';

export const levelOptions: { key: ExperienceLevel; title: string; subtitle: string }[] = [
  { key: 'new', title: 'New Muslim / revert', subtitle: "I'm new to the faith and want to learn the basics." },
  { key: 'beginner', title: 'Beginner', subtitle: 'I know a little and want to build on it.' },
  { key: 'advanced', title: 'Advanced', subtitle: 'I want to go deeper.' },
];

export function parseExperienceLevel(value: string | null): ExperienceLevel {
  return value === 'new' || value === 'advanced' || value === 'beginner' ? value : 'beginner';
}

export async function loadExperienceLevel(): Promise<ExperienceLevel> {
  try {
    const saved = await userStorage.getItem(LEVEL_KEY);
    if (saved !== null) return parseExperienceLevel(saved);

    // Nothing saved for this account yet: take over the level chosen in onboarding.
    const pending = await AsyncStorage.getItem(PENDING_LEVEL_KEY);
    if (pending === null) return 'beginner';
    const level = parseExperienceLevel(pending);
    if (await userStorage.signedIn()) {
      await userStorage.setItem(LEVEL_KEY, level);
      await AsyncStorage.removeItem(PENDING_LEVEL_KEY);
    }
    return level;
  } catch {
    return 'beginner';
  }
}

export async function saveExperienceLevel(level: ExperienceLevel): Promise<void> {
  try {
    await userStorage.setItem(LEVEL_KEY, level);
  } catch {
    // Best-effort — the choice just won't survive a restart.
  }
}
