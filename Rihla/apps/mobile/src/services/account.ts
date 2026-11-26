import { deleteUser, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';

import { auth, db } from './firebase';
import { cancelAllReminders } from './notifications';
import { clearUserStorage } from './user-storage';

// Permanently deletes the signed-in account: the profile saved online, the
// login itself, and everything stored on this phone for it.
//
// The password is asked for again first (Firebase requires a recent sign-in for
// this, and it stops someone with an unlocked phone from wiping the account).
// The online profile goes before the login: once the login is gone we could no
// longer prove we own that document, and it would be left behind.
export async function deleteAccount(password: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw Object.assign(new Error('Not signed in'), { code: 'auth/no-current-user' });
  if (!user.email) throw Object.assign(new Error('No email on this account'), { code: 'auth/requires-recent-login' });
  if (!password) throw Object.assign(new Error('Password required'), { code: 'auth/missing-password' });

  const uid = user.uid;
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  await deleteDoc(doc(db, 'users', uid));
  await deleteUser(user);

  // The account is gone; tidying up this phone is best-effort.
  await Promise.allSettled([clearUserStorage(uid), cancelAllReminders()]);
}
