/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  claimLegacyData,
  clearUserKeys,
  LEGACY_OWNER_KEY,
  scopedKey,
  shouldClearReminders,
  type KeyValueStore,
} from './storage-scope';

function memoryStore(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const store: KeyValueStore = {
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => void data.set(key, value),
    removeItem: async (key) => void data.delete(key),
    getAllKeys: async () => [...data.keys()],
  };
  return { store, data };
}

test('scopedKey puts the user id between the app prefix and the name', () => {
  assert.equal(scopedKey('abc', 'rihla:goals'), 'rihla:u:abc:goals');
  assert.equal(scopedKey('abc', 'goals'), 'rihla:u:abc:goals');
  assert.throws(() => scopedKey('', 'rihla:goals'));
});

test('two accounts never get the same key for the same data', () => {
  assert.notEqual(scopedKey('alice', 'rihla:conversations'), scopedKey('bob', 'rihla:conversations'));
});

test('the first account to sign in takes over the old shared data', async () => {
  const { store, data } = memoryStore({
    'rihla:conversations': '[{"id":1}]',
    'rihla:goals': '[]',
    'rihla:themePreference': 'dark',
    'rihla:pendingExperienceLevel': 'new',
  });
  await claimLegacyData(store, 'alice');

  assert.equal(data.get('rihla:u:alice:conversations'), '[{"id":1}]');
  assert.equal(data.get('rihla:u:alice:goals'), '[]');
  assert.equal(data.has('rihla:conversations'), false, 'old shared copy is removed');
  assert.equal(data.get(LEGACY_OWNER_KEY), 'alice');
  // Device-level choices stay where they are.
  assert.equal(data.get('rihla:themePreference'), 'dark');
  assert.equal(data.get('rihla:pendingExperienceLevel'), 'new');
});

test('a second account on the same phone does not see the first one’s data', async () => {
  const { store, data } = memoryStore({ 'rihla:conversations': '[{"id":1}]' });
  await claimLegacyData(store, 'alice');
  await claimLegacyData(store, 'bob');

  assert.equal(data.has('rihla:u:bob:conversations'), false);
  assert.equal(data.get('rihla:u:alice:conversations'), '[{"id":1}]');
  assert.equal(data.get(LEGACY_OWNER_KEY), 'alice');
});

test('claiming twice for the same account changes nothing', async () => {
  const { store, data } = memoryStore({ 'rihla:goals': '["x"]' });
  await claimLegacyData(store, 'alice');
  await store.setItem('rihla:u:alice:goals', '["edited"]');
  await claimLegacyData(store, 'alice');
  assert.equal(data.get('rihla:u:alice:goals'), '["edited"]');
});

test('claiming never overwrites what the account already saved', async () => {
  const { store, data } = memoryStore({ 'rihla:goals': '["old"]', 'rihla:u:alice:goals': '["new"]' });
  await claimLegacyData(store, 'alice');
  assert.equal(data.get('rihla:u:alice:goals'), '["new"]');
  assert.equal(data.has('rihla:goals'), false);
});

test('a phone with no old data still records an owner and creates nothing else', async () => {
  const { store, data } = memoryStore();
  await claimLegacyData(store, 'alice');
  assert.deepEqual([...data.entries()], [[LEGACY_OWNER_KEY, 'alice']]);
});

test('data saved by other apps is left alone', async () => {
  const { store, data } = memoryStore({ 'someOtherLib:token': 'x' });
  await claimLegacyData(store, 'alice');
  assert.equal(data.get('someOtherLib:token'), 'x');
});

test('reminders are dropped on sign-out and when a different account signs in', () => {
  assert.equal(shouldClearReminders('alice', null), true, 'signed out');
  assert.equal(shouldClearReminders('alice', 'bob'), true, 'switched account');
  assert.equal(shouldClearReminders(null, null), true, 'still signed out');
});

test('reminders are kept when the same account is restored or signs in again', () => {
  assert.equal(shouldClearReminders(undefined, 'alice'), false, 'app opened with a saved login');
  assert.equal(shouldClearReminders(null, 'alice'), false, 'signed in from the login screen');
  assert.equal(shouldClearReminders('alice', 'alice'), false, 'token refresh');
});

test('clearUserKeys removes one account’s data and nothing else', async () => {
  const { store, data } = memoryStore({
    'rihla:u:alice:goals': '1',
    'rihla:u:alice:conversations': '2',
    'rihla:u:alicia:goals': '3',
    'rihla:u:bob:goals': '4',
    'rihla:themePreference': 'dark',
  });
  const removed = await clearUserKeys(store, 'alice');
  assert.equal(removed, 2);
  assert.deepEqual([...data.keys()].sort(), ['rihla:themePreference', 'rihla:u:alicia:goals', 'rihla:u:bob:goals']);
});
