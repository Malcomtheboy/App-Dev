import AsyncStorage from '@react-native-async-storage/async-storage';
import { deleteUser, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { collection, doc, getDocsFromServer, limit, query, writeBatch } from 'firebase/firestore';

import { auth, db } from './firebase';
import { cancelAllReminders } from './notifications';
import { clearUserStorage } from './user-storage';

// Deleting a Firestore parent does not delete its subcollections. Keep this
// list updated whenever another user-owned Firestore collection is introduced.
const USER_COLLECTIONS = ['bookmarks', 'quran', 'goals', 'prayerDays', 'settings', 'arabicProgress', 'activityDays', 'startHere'] as const;

async function deleteUserCollection(uid: string, name: string): Promise<void> {
  const ref = collection(db, 'users', uid, name);
  while (true) {
    if (auth.currentUser?.uid !== uid) throw new Error('Account changed during deletion.');
    const snapshot = await getDocsFromServer(query(ref, limit(400)));
    if (snapshot.empty) return;
    const batch = writeBatch(db);
    snapshot.docs.forEach(item => batch.delete(item.ref));
    await batch.commit();
  }
}

export async function deleteAccount(password: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw Object.assign(new Error('Not signed in'), { code: 'auth/no-current-user' });
  if (!user.email) throw Object.assign(new Error('No email on this account'), { code: 'auth/requires-recent-login' });
  if (!password) throw Object.assign(new Error('Password required'), { code: 'auth/missing-password' });

  const uid = user.uid;
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  for (const name of USER_COLLECTIONS) await deleteUserCollection(uid, name);
  if (auth.currentUser?.uid !== uid) throw new Error('Account changed during deletion.');
  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', uid));
  await batch.commit();
  await deleteUser(user);

  await Promise.allSettled([
    clearUserStorage(uid),
    AsyncStorage.multiRemove([`rihla:experienceLevel:${uid}`, `rihla:activityDates:${uid}`, `rihla:totalCompletions:${uid}`]),
    cancelAllReminders(),
  ]);
}
