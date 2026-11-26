/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accountDeletionMessage, passwordResetOutcome, verificationEmailOutcome } from './auth-messages';

const fail = (code: string) => Object.assign(new Error(code), { code });

test('a successful request says a link is on its way', () => {
  const outcome = passwordResetOutcome();
  assert.equal(outcome.sent, true);
  assert.match(outcome.message, /reset link is on its way/);
});

test('an unknown address gets exactly the same answer as a known one', () => {
  assert.deepEqual(passwordResetOutcome(fail('auth/user-not-found')), passwordResetOutcome());
});

test('a malformed address asks for a valid one', () => {
  for (const code of ['auth/invalid-email', 'auth/missing-email']) {
    assert.deepEqual(passwordResetOutcome(fail(code)), { sent: false, message: 'Enter a valid email address.' });
  }
});

test('rate limiting and connection problems have their own messages', () => {
  assert.match(passwordResetOutcome(fail('auth/too-many-requests')).message, /too many attempts/i);
  assert.match(passwordResetOutcome(fail('auth/network-request-failed')).message, /internet connection/i);
  assert.equal(passwordResetOutcome(fail('auth/too-many-requests')).sent, false);
});

test('anything unexpected is reported as not sent, without leaking the error', () => {
  for (const error of [fail('auth/internal-error'), new Error('boom'), 'oops', { }]) {
    const outcome = passwordResetOutcome(error);
    assert.equal(outcome.sent, false);
    assert.equal(outcome.message, "We couldn't send the reset email. Please try again in a moment.");
  }
});

test('deleting an account: a wrong password is called out, not reported as a crash', () => {
  for (const code of ['auth/wrong-password', 'auth/invalid-credential']) {
    assert.match(accountDeletionMessage(fail(code)), /password isn't right/);
  }
  assert.match(accountDeletionMessage(fail('auth/missing-password')), /Enter your password/);
});

test('deleting an account: stale logins and connection problems get actionable messages', () => {
  assert.match(accountDeletionMessage(fail('auth/requires-recent-login')), /sign out and back in/);
  assert.match(accountDeletionMessage(fail('auth/network-request-failed')), /internet connection/);
  assert.match(accountDeletionMessage(fail('auth/too-many-requests')), /Too many attempts/);
});

test('deleting an account: anything unexpected falls back without leaking the error', () => {
  for (const error of [fail('auth/internal-error'), new Error('secret detail'), 'oops', null, undefined]) {
    const message = accountDeletionMessage(error);
    assert.equal(message, "We couldn't finish deleting your account. Please try again.");
    assert.doesNotMatch(message, /secret/);
  }
});

test('verification email: success, rate limit, offline and unknown failures', () => {
  assert.deepEqual(verificationEmailOutcome().ok, true);
  assert.equal(verificationEmailOutcome(fail('auth/too-many-requests')).ok, false);
  assert.match(verificationEmailOutcome(fail('auth/too-many-requests')).message, /wait a few minutes/);
  assert.match(verificationEmailOutcome(fail('auth/network-request-failed')).message, /internet connection/);
  assert.match(verificationEmailOutcome(new Error('boom')).message, /couldn't send/);
});
