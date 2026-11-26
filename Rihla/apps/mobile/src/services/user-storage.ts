import AsyncStorage from '@react-native-async-storage/async-storage';

import { auth } from './firebase';
import { claimLegacyData, clearUserKeys, scopedKey } from './storage-scope';

// Drop-in replacement for AsyncStorage for anything personal (progress, chats,
// bookmarks, goals…). Every key is stored under the signed-in account's id, so a
// second person signing in on the same phone never sees the first one's data.
// Pass the same 'rihla:…' names the app always used.
//
// Signed out, nothing personal is read or saved: reads return null and writes
// are dropped. Device-level choices (theme, the level picked in onboarding) go
// through AsyncStorage directly instead.

const claims = new Map<string, Promise<void>>();

// Moves data from before the per-account split to its owner, once per account
// per app session. A failed attempt is forgotten so the next call retries.
function ensureClaimed(uid: string): Promise<void> {
  let claim = claims.get(uid);
  if (!claim) {
    claim = claimLegacyData(AsyncStorage, uid).catch((error) => {
      claims.delete(uid);
      throw error;
    });
    claims.set(uid, claim);
  }
  return claim;
}

async function scopedKeyForCurrentUser(key: string): Promise<string | null> {
  // Wait until Firebase has restored the saved login, or we would wrongly
  // treat a signed-in person as signed out right after the app opens.
  await auth.authStateReady();
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  await ensureClaimed(uid);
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
  claims.delete(uid);
  return clearUserKeys(AsyncStorage, uid);
}
