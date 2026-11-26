import { auth } from './firebase';
import type { ExperienceLevel } from './experience-level';
import { ApiError } from './api-errors';
import { API_URL, apiJson } from './http';

export type ChatTurn = { role: 'user' | 'assistant'; text: string };

// A reference the server has checked really exists, so it is safe to link to.
export type AiSource =
  | { kind: 'quran'; label: string; surahId: number; ayah: number }
  | { kind: 'hadith'; label: string; collection: string; number?: number; section: number; excerpt: string };

// `via: 'library'` means the answer was looked up in our own hadith library
// rather than written by the AI (so it cost no AI request).
export type AiAnswer = { reply: string; sources: AiSource[]; via?: 'library' };

// Gemini can be slow (the server may retry once on a busy model), so the AI
// gets longer than ordinary calls before we give up.
const AI_TIMEOUT_MS = 45_000;

// A new ID token (it carries the "email confirmed" flag), but only when Firebase
// says the address is confirmed. Null when it isn't, or when we can't tell.
async function refreshedTokenIfVerified(user: NonNullable<typeof auth.currentUser>): Promise<string | null> {
  try {
    await user.reload();
    return user.emailVerified ? await user.getIdToken(true) : null;
  } catch {
    return null;
  }
}

export async function askAi(message: string, history: ChatTurn[] = [], level?: ExperienceLevel): Promise<AiAnswer> {
  const user = auth.currentUser;
  if (!user) throw new ApiError('auth', undefined, 'Sign in to use the AI.');
  if (!__DEV__ && !API_URL.startsWith('https://')) {
    throw new ApiError('server', undefined, 'A secure AI connection is not configured.');
  }

  // Firebase refreshes expired tokens automatically; never persist a separate token copy.
  const token = await user.getIdToken().catch(() => {
    throw new ApiError('offline');
  });

  const post = (idToken: string) =>
    apiJson<{ reply?: unknown; sources?: unknown; via?: unknown }>(
      '/api/ai/ask',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ message, history, level }),
      },
      AI_TIMEOUT_MS
    );

  let data: Awaited<ReturnType<typeof post>>;
  try {
    data = await post(token);
  } catch (error) {
    // 403 means the server doesn't see a confirmed email. If the person has
    // confirmed it since this login token was issued, a fresh token fixes that,
    // so try once more with one before telling them to confirm.
    if (!(error instanceof ApiError) || error.status !== 403) throw error;
    const fresh = await refreshedTokenIfVerified(user);
    if (!fresh) throw error;
    data = await post(fresh);
  }

  if (typeof data.reply !== 'string') {
    throw new ApiError('server', undefined, 'The AI sent an empty answer. Please try again.');
  }

  return {
    reply: data.reply,
    sources: Array.isArray(data.sources) ? (data.sources as AiSource[]) : [],
    ...(data.via === 'library' && { via: 'library' as const }),
  };
}
