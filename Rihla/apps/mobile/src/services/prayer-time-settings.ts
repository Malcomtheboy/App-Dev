import { userStorage } from '@/services/user-storage';
import { auth } from '@/services/firebase';

export type MethodKey = 'MuslimWorldLeague' | 'Egyptian' | 'Karachi' | 'UmmAlQura' | 'NorthAmerica' | 'MoonsightingCommittee';
export const calculationMethods: { key: MethodKey; label: string }[] = [
  { key: 'MuslimWorldLeague', label: 'Muslim World League' },
  { key: 'UmmAlQura', label: 'Umm al-Qura, Makkah' },
  { key: 'Egyptian', label: 'Egyptian General Authority' },
  { key: 'Karachi', label: 'University of Islamic Sciences, Karachi' },
  { key: 'NorthAmerica', label: 'ISNA, North America' },
  { key: 'MoonsightingCommittee', label: 'Moonsighting Committee' },
];

const KEY = 'rihla:prayerTimeSettings';
const listeners = new Set<(uid: string, settings: PrayerTimeSettings) => void>();
export type ManualLocation = { latitude: number; longitude: number; label: string };
export type PrayerTimeSettings = { method: MethodKey; jumuah: string; manualLocation?: ManualLocation };
export const defaultPrayerTimeSettings: PrayerTimeSettings = { method: 'MuslimWorldLeague', jumuah: '' };
export function validJumuah(value: string) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(value); }
export async function loadPrayerTimeSettings(): Promise<PrayerTimeSettings> {
  try {
    const raw = await userStorage.getItem(KEY);
    const saved = raw ? JSON.parse(raw) : {};
    return {
      method: calculationMethods.some((item) => item.key === saved.method) ? saved.method : 'MuslimWorldLeague',
      jumuah: typeof saved.jumuah === 'string' && validJumuah(saved.jumuah) ? saved.jumuah : '',
      ...(saved.manualLocation && Number.isFinite(saved.manualLocation.latitude) && Number.isFinite(saved.manualLocation.longitude) && typeof saved.manualLocation.label === 'string'
        ? { manualLocation: { latitude: saved.manualLocation.latitude, longitude: saved.manualLocation.longitude, label: saved.manualLocation.label } }
        : {}),
    };
  } catch { return defaultPrayerTimeSettings; }
}
export async function savePrayerTimeSettings(settings: PrayerTimeSettings) {
  await auth.authStateReady();
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to save prayer settings');
  await userStorage.setItem(KEY, JSON.stringify(settings));
  if (auth.currentUser?.uid === uid) listeners.forEach((listener) => listener(uid, settings));
}
export function subscribePrayerTimeSettings(listener: (uid: string, settings: PrayerTimeSettings) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
