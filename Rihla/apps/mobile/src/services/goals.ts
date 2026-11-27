import { collection, doc, runTransaction, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export type Goal = { id: string; name: string; target: number; current: number; remindDaily: boolean };
export const initialGoals: Goal[] = [
  { id: 'g1', name: 'Complete five daily prayers', target: 5, current: 0, remindDaily: false },
  { id: 'g2', name: 'Read Quran', target: 7, current: 0, remindDaily: false },
  { id: 'g3', name: 'Learn a hadith', target: 3, current: 0, remindDaily: false },
];
export const goalsRef = (uid: string) => collection(db, 'users', uid, 'goals');
function currentUid() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to save your goals.');
  return uid;
}
export function addGoal(goal: Omit<Goal, 'id'>) {
  const reference = doc(goalsRef(currentUid()));
  return { id: reference.id, saved: setDoc(reference, { ...goal, id: reference.id }) };
}
export async function completeGoalStep(goal: Goal): Promise<number | null> {
  const reference = doc(goalsRef(currentUid()), goal.id);
  return runTransaction(db, async transaction => {
    const snapshot = await transaction.get(reference);
    const existing = snapshot.exists() ? snapshot.data() as Goal : goal;
    if (existing.current >= existing.target) return null;
    const current = existing.current + 1;
    transaction.set(reference, { ...existing, current });
    return current;
  });
}
