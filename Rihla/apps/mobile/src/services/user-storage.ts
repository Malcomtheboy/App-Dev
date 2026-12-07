import AsyncStorage from '@react-native-async-storage/async-storage';

import { auth } from './firebase';
import { clearUserKeys, scopedKey } from './storage-scope';

// Drop-in replacement for AsyncStorage for anything personal (progress, chats,
// bookmarks, goals…). Every key is stored under the signed-in account's id, so a
// second person signing in on the same phone never sees the first one's data.
// Pass the same 'rihla:…' names the app always used.
//
// Signed out, nothing personal is read or saved: reads return null and writes
// are dropped. Device-level choices (theme, the level picked in onboarding) go
// through AsyncStorage directly instead.

// Legacy values are left untouched until their owner can be confirmed.
async function scopedKeyForCurrentUser(key: string): Promise<string | null> {
  // Wait until Firebase has restored the saved login, or we would wrongly
  // treat a signed-in person as signed out right after the app opens.
  await auth.authStateReady();
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  return scopedKey(uid, key);
}

export const userStorage = {
  // True once Firebase has settled and someone is signed in.
  async signedIn(): Promise<boolean> {
    await auth.authStateReady();
    return !!auth.currentUser;
  },

  async getItem(key: string): Promise<string | null> {
    const scoped = await scopedKeyForCurrentUser(key);
    return scoped ? AsyncStorage.getItem(scoped) : null;
  },

  async setItem(key: string, value: string): Promise<void> {
    const scoped = await scopedKeyForCurrentUser(key);
    if (scoped) await AsyncStorage.setItem(scoped, value);
  },

  async removeItem(key: string): Promise<void> {
    const scoped = await scopedKeyForCurrentUser(key);
    if (scoped) await AsyncStorage.removeItem(scoped);
  },
};

// Wipes everything saved on this phone for one account (used when it is deleted).
export function clearUserStorage(uid: string): Promise<number> {
  return clearUserKeys(AsyncStorage, uid);
}
