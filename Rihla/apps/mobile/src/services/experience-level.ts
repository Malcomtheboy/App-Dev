import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export type ExperienceLevel = 'new' | 'beginner' | 'advanced';
export const LEVEL_KEY = 'rihla:pendingExperienceLevel';
const cacheKey = (uid: string) => `rihla:experienceLevel:${uid}`;


export const levelOptions: { key: ExperienceLevel; title: string; subtitle: string }[] = [
  { key: 'new', title: 'Learn the basics', subtitle: 'Start with foundational topics at your own pace.' },
  { key: 'beginner', title: 'Build on what I know', subtitle: 'Grow your knowledge and practice.' },
  { key: 'advanced', title: 'Explore in depth', subtitle: 'Explore topics and sources in more detail.' },
];

export function parseExperienceLevel(value: unknown): ExperienceLevel {
  return value === 'new' || value === 'advanced' || value === 'beginner' ? value : 'beginner';
}

export async function loadExperienceLevel(): Promise<ExperienceLevel> {
  const uid = auth.currentUser?.uid;
  if (!uid) return 'beginner';
  try {
    const snapshot = await getDoc(doc(db, 'users', uid, 'settings', 'learning'));
    if (snapshot.exists()) {
      const level = parseExperienceLevel(snapshot.data().level);
      await AsyncStorage.setItem(cacheKey(uid), level);
      return level;
    }
  } catch {
    // A per-account cache supports use when the server is unavailable.
  }
  return parseExperienceLevel(await AsyncStorage.getItem(cacheKey(uid)).catch(() => null));
}

export async function saveExperienceLevel(level: ExperienceLevel, uid = auth.currentUser?.uid): Promise<void> {
  if (!uid) throw new Error('Sign in before changing your learning preference.');
  await setDoc(doc(db, 'users', uid, 'settings', 'learning'), { level }, { merge: true });
  await AsyncStorage.setItem(cacheKey(uid), level).catch(() => {});
}
