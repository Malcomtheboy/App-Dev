import { collection, deleteField, doc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';
import { dateKey } from './date-key';

import type { Prayer } from './prayer-math';
export { PRAYERS, getDailyPrayerCounts, getFajrOnTimeRate } from './prayer-math';
export type { Prayer, DayLog, PrayerLog } from './prayer-math';

export const prayerLogRef = (uid: string) => collection(db, 'users', uid, 'prayerDays');

function todayRef() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to save your prayers.');
  return doc(prayerLogRef(uid), dateKey(new Date()));
}

export function markPrayerDone(prayer: Prayer, onTime: boolean): Promise<void> {
  return setDoc(todayRef(), { [prayer]: { completedAt: Date.now(), onTime } }, { merge: true });
}

export function unmarkPrayerDone(prayer: Prayer): Promise<void> {
  return setDoc(todayRef(), { [prayer]: deleteField() }, { merge: true });
}
