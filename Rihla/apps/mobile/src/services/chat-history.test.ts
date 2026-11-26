/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { historyOf } from './chat-history';

const user = (text: string) => ({ role: 'user' as const, text });
const ai = (text: string) => ({ role: 'assistant' as const, text });
const failed = (text: string) => ({ role: 'assistant' as const, text, failed: true });

test('a normal conversation is passed through in order', () => {
  assert.deepEqual(historyOf([user('a'), ai('b'), user('c'), ai('d')]), [user('a'), ai('b'), user('c'), ai('d')]);
});

test('a failed answer and the question it never got a reply to are dropped', () => {
  assert.deepEqual(historyOf([user('a'), ai('b'), user('c'), failed("You seem to be offline.")]), [user('a'), ai('b')]);
});

test('turns after a failure still alternate user and assistant', () => {
  const turns = historyOf([user('a'), failed('offline'), user('a again'), ai('b')]);
  assert.deepEqual(turns, [user('a again'), ai('b')]);
  turns.forEach((turn, index) => assert.equal(turn.role, index % 2 === 0 ? 'user' : 'assistant'));
});

test('failure notes never carry through as AI turns', () => {
  assert.deepEqual(historyOf([failed('x')]), []);
  assert.deepEqual(historyOf([]), []);
  assert.equal(historyOf([user('a'), failed('x'), user('b'), failed('y')]).length, 0);
});

test('a question that is still waiting for its answer is kept', () => {
  assert.deepEqual(historyOf([user('a'), ai('b'), user('c')]), [user('a'), ai('b'), user('c')]);
});
