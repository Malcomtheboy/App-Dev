import Constants from 'expo-constants';
import { ApiError, classifyStatus } from './api-errors';

// Auto-detects the API host so this works out of the box on web, on a
// simulator, and on a physical device connected through Expo Go / a dev
// build — without anyone having to hardcode their machine's LAN IP.
//
// Priority:
// 1. EXPO_PUBLIC_API_URL, if set (the deployed backend)
// 2. The host Metro is actually being served from (Constants.expoConfig.hostUri)
//    — already the correct LAN IP when testing on a physical device.
// 3. localhost, as a safe fallback for web/simulator.
function resolveApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl) return envUrl.replace(/\/+$/, '');

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants as unknown as { manifest2?: { extra?: { expoClient?: { hostUri?: string } } } }).manifest2?.extra
      ?.expoClient?.hostUri;

  const host = hostUri?.split(':')[0];
  if (host && host !== '') return `http://${host}:3000`;

  return 'http://localhost:3000';
}

export const API_URL = resolveApiUrl();

const DEFAULT_TIMEOUT_MS = 15_000;

// Calls the Rihla API and returns the parsed JSON. Every failure becomes an
// ApiError (offline, timeout, auth, limit or server), and a request that stalls
// is cut off instead of leaving a spinner on screen forever. The timer covers
// reading the body too, not just the first byte.
export async function apiJson<T>(path: string, init: RequestInit = {}, timeoutMs = DEFAULT_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(`${API_URL}${path}`, { ...init, signal: controller.signal });

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      const message = typeof body?.error === 'string' ? body.error : undefined;
      throw new ApiError(classifyStatus(response.status), response.status, message);
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(timedOut ? 'timeout' : 'offline');
  } finally {
    clearTimeout(timer);
  }
}
