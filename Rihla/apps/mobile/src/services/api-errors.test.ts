/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, classifyStatus, failureTitle, friendlyMessage, isRetryable } from './api-errors';

test('status codes map to the failure a person can act on', () => {
  assert.equal(classifyStatus(401), 'auth');
  assert.equal(classifyStatus(403), 'auth');
  assert.equal(classifyStatus(429), 'limit');
  assert.equal(classifyStatus(500), 'server');
  assert.equal(classifyStatus(502), 'server');
  assert.equal(classifyStatus(400), 'server');
});

test('offline and timeout read as connection problems, naming no server detail', () => {
  assert.match(friendlyMessage(new ApiError('offline'), 'the Surah list'), /offline/i);
  assert.match(friendlyMessage(new ApiError('timeout'), 'the Surah list'), /too long/i);
  assert.equal(failureTitle(new ApiError('offline')), "You're offline");
  assert.equal(failureTitle(new ApiError('timeout')), 'Taking too long');
});

test('server wording is shown only when the caller trusts it', () => {
  const error = new ApiError('server', 500, 'Kunne ikke hente suraher');
  assert.equal(friendlyMessage(error, 'the Surah list'), "Couldn't load the Surah list right now. Please try again in a moment.");
  assert.equal(friendlyMessage(error, 'the Surah list', { trustServer: true }), 'Kunne ikke hente suraher');
});

test('AI limit and sign-in messages from our server reach the person', () => {
  const limit = new ApiError('limit', 429, 'You have sent too many AI messages. Please try again in a minute.');
  assert.equal(friendlyMessage(limit, 'an answer', { trustServer: true }), 'You have sent too many AI messages. Please try again in a minute.');
  assert.match(friendlyMessage(new ApiError('limit', 429), 'an answer'), /too many requests/i);
  assert.match(friendlyMessage(new ApiError('auth', 401), 'an answer'), /sign in/i);
  assert.equal(failureTitle(limit), 'Slow down a little');
  assert.equal(failureTitle(new ApiError('auth', 401)), 'Sign in needed');
  assert.equal(failureTitle(new ApiError('auth', 403)), 'Confirm your email');
});

test('anything that is not an ApiError gets a generic, honest message', () => {
  assert.equal(friendlyMessage(new TypeError('x'), 'this chapter'), "Couldn't load this chapter. Please try again.");
  assert.equal(friendlyMessage(undefined, 'this chapter'), "Couldn't load this chapter. Please try again.");
  assert.equal(failureTitle('boom'), 'Could not load');
});

test('only sign-in failures are not worth retrying', () => {
  assert.equal(isRetryable(new ApiError('offline')), true);
  assert.equal(isRetryable(new ApiError('server', 500)), true);
  assert.equal(isRetryable(new ApiError('limit', 429)), true);
  assert.equal(isRetryable(new ApiError('auth', 401)), false);
  assert.equal(isRetryable(new Error('x')), true);
});
