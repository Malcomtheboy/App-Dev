// Pure logic for keeping on-device data separate per account. No React Native
// or Firebase imports here, so it can be tested with an in-memory store.

export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys(): Promise<readonly string[]>;
}

const APP_PREFIX = 'rihla:';
const USER_PREFIX = 'rihla:u:';

// Remembers which account took over the data saved before storage was split per
// user. Device-level: it belongs to the phone, not to any one account.
export const LEGACY_OWNER_KEY = 'rihla:legacyClaimedBy';

// Choices that belong to the phone rather than a person (light/dark mode, and
// the experience level picked in onboarding before anyone has signed in).
export const DEVICE_KEYS: readonly string[] = [
  'rihla:themePreference',
  'rihla:pendingExperienceLevel',
  LEGACY_OWNER_KEY,
];

// 'rihla:goals' -> 'rihla:u:<uid>:goals'
export function scopedKey(uid: string, key: string): string {
  if (!uid) throw new Error('scopedKey needs a user id');
  const name = key.startsWith(APP_PREFIX) ? key.slice(APP_PREFIX.length) : key;
  return `${USER_PREFIX}${uid}:${name}`;
}

function isLegacyKey(key: string): boolean {
  return key.startsWith(APP_PREFIX) && !key.startsWith(USER_PREFIX) && !DEVICE_KEYS.includes(key);
}

// Before this change every account on a phone shared one set of keys. The first
// account to sign in afterwards takes those over (it is almost always the one
// person who has been using the app); anyone else starts clean. Safe to call
// repeatedly: once an owner is recorded, it does nothing for anyone.
export async function claimLegacyData(store: KeyValueStore, uid: string): Promise<void> {
  const owner = await store.getItem(LEGACY_OWNER_KEY);
  if (owner !== null) return;

  const legacyKeys = (await store.getAllKeys()).filter(isLegacyKey);
  for (const key of legacyKeys) {
    const value = await store.getItem(key);
    if (value !== null) {
      const target = scopedKey(uid, key);
      // Never overwrite something the account already saved under its own key.
      if ((await store.getItem(target)) === null) await store.setItem(target, value);
    }
    await store.removeItem(key);
  }
  // Written last: if anything above throws, the next launch simply tries again.
  await store.setItem(LEGACY_OWNER_KEY, uid);
}

// Scheduled reminders live on the phone, not in the account, so they would keep
// ringing for whoever used it last. Called each time the signed-in account
// changes: `previous` is undefined until the first answer from Firebase.
export function shouldClearReminders(previous: string | null | undefined, next: string | null): boolean {
  if (next === null) return true; // signed out
  return typeof previous === 'string' && previous !== next; // a different account signed in
}

// Deletes everything saved on this phone for one account.
export async function clearUserKeys(store: KeyValueStore, uid: string): Promise<number> {
  const prefix = `${USER_PREFIX}${uid}:`;
  const keys = (await store.getAllKeys()).filter((key) => key.startsWith(prefix));
  for (const key of keys) await store.removeItem(key);
  return keys.length;
}
