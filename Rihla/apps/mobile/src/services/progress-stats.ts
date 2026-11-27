import { collection, doc, getDocs, increment, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { dateKey } from './date-key';
import { summarizeActivity } from './activity-math';

function activityDay() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to save your progress.');
  return doc(db, 'users', uid, 'activityDays', dateKey(new Date()));
}

// Firestore queues writes while the app remains open offline. Counts are stored
// per day, and atomic increments prevent different devices overwriting each other.
export async function recordActivity(): Promise<void> {
  await setDoc(activityDay(), { active: true }, { merge: true });
}

export async function recordCompletion(): Promise<void> {
  await setDoc(activityDay(), { active: true, completions: increment(1) }, { merge: true });
}

export async function undoCompletion(): Promise<void> {
  await setDoc(activityDay(), { completions: increment(-1) }, { merge: true });
}

export type ProgressStats = { streak: number; level: number; completions: number };

export async function getProgressStats(): Promise<ProgressStats> {
  const uid = auth.currentUser?.uid;
  if (!uid) return { streak: 0, level: 1, completions: 0 };
  const snapshot = await getDocs(collection(db, 'users', uid, 'activityDays'));
  return summarizeActivity(snapshot.docs.map(item => ({ ...item.data(), date: item.id })), new Date());
}
