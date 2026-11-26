// Why a request to the Rihla API failed, in terms a person can act on.
export type ApiFailure = 'offline' | 'timeout' | 'auth' | 'limit' | 'server';

export class ApiError extends Error {
  readonly kind: ApiFailure;
  readonly status?: number;
  // What our own API said, when it said something meant for people (the AI route does).
  readonly serverMessage?: string;

  constructor(kind: ApiFailure, status?: number, serverMessage?: string) {
    super(serverMessage ?? `API request failed (${kind}${status ? ` ${status}` : ''})`);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.serverMessage = serverMessage;
  }
}

export function classifyStatus(status: number): ApiFailure {
  if (status === 401 || status === 403) return 'auth';
  if (status === 429) return 'limit';
  return 'server';
}

// `what` completes "Couldn't load …", e.g. "the Surah list". Server wording is
// only shown when the caller trusts it (the AI route's messages are written for
// people; the Quran and Hadith routes' are developer-facing and in Norwegian).
export function friendlyMessage(error: unknown, what: string, options: { trustServer?: boolean } = {}): string {
  if (!(error instanceof ApiError)) return `Couldn't load ${what}. Please try again.`;

  switch (error.kind) {
    case 'offline':
      return "You seem to be offline. Check your connection and try again.";
    case 'timeout':
      return 'This is taking too long. Check your connection and try again.';
    case 'auth':
      return (options.trustServer && error.serverMessage) || 'Please sign in again to continue.';
    case 'limit':
      return (options.trustServer && error.serverMessage) || 'Too many requests right now. Try again in a minute.';
    default:
      return (options.trustServer && error.serverMessage) || `Couldn't load ${what} right now. Please try again in a moment.`;
  }
}

// A short heading to go with the message above.
export function failureTitle(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.kind === 'offline') return "You're offline";
    if (error.kind === 'timeout') return 'Taking too long';
    if (error.kind === 'limit') return 'Slow down a little';
    // The AI route answers 403 when the account's email isn't confirmed yet.
    if (error.kind === 'auth') return error.status === 403 ? 'Confirm your email' : 'Sign in needed';
  }
  return 'Could not load';
}

export function isRetryable(error: unknown): boolean {
  return !(error instanceof ApiError) || error.kind !== 'auth';
}
