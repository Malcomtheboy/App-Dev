import { collection, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export type DhikrProgress = { count: number; updatedAt: number };
export type DhikrProgressMap = Record<string, DhikrProgress>;

function requireUid() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to save your dhikr progress.');
  return uid;
}

export const adhkarProgressRef = (uid: string) => collection(db, 'users', uid, 'adhkar');
export const adhkarItemRef = (uid: string, id: string) => doc(adhkarProgressRef(uid), id);

export function subscribeAdhkarProgress(uid: string, next: (progress: DhikrProgressMap, fromCache: boolean) => void, fail: () => void) {
  return onSnapshot(adhkarProgressRef(uid), { includeMetadataChanges: true }, snapshot => {
    const progress: DhikrProgressMap = {};
    snapshot.docs.forEach(item => {
      const data = item.data();
      const count = Number(data.count);
      if (Number.isFinite(count) && count >= 0) progress[item.id] = { count: Math.floor(count), updatedAt: Number(data.updatedAt) || 0 };
    });
    next(progress, snapshot.metadata.fromCache);
  }, fail);
}

export function saveDhikrCount(id: string, count: number) {
  return setDoc(adhkarItemRef(requireUid(), id), { count: Math.max(0, Math.floor(count)), updatedAt: Date.now() }, { merge: true });
}
