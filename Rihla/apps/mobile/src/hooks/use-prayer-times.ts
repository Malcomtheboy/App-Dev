import * as Location from 'expo-location';
import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getNextPrayer, validPrayerTimes } from '@/services/next-prayer';
import { calculationMethods, defaultPrayerTimeSettings, loadPrayerTimeSettings, savePrayerTimeSettings, subscribePrayerTimeSettings, type ManualLocation, type MethodKey } from '@/services/prayer-time-settings';
import { auth } from '@/services/firebase';

export { calculationMethods };

// Shared hook: current location, today's prayer times (via `adhan`), and a live clock.
// Used by both the Prayer times screen and the Reminders sheet on Progress, so both
// speak from the same real calculation instead of duplicating the location/permission
// plumbing.
export function usePrayerTimes() {
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const [settings, setSettings] = useState(defaultPrayerTimeSettings);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const method = settings.method;
  useEffect(() => subscribePrayerTimeSettings((uid, value) => {
    if (auth.currentUser?.uid === uid) { setSettings(value); setSettingsLoaded(true); }
  }), []);
  useFocusEffect(useCallback(() => {
    let live = true;
    setSettingsLoaded(false);
    void loadPrayerTimeSettings().then((value) => { if (live) { setSettings(value); setSettingsLoaded(true); } });
    setRetryCount((value) => value + 1);
    return () => { live = false; };
  }, []));
  const setMethod = async (value: MethodKey) => {
    const next = { ...settings, method: value };
    await savePrayerTimeSettings(next);
    setSettings(next);
  };
  const setJumuah = async (value: string) => {
    const next = { ...settings, jumuah: value };
    await savePrayerTimeSettings(next);
    setSettings(next);
  };
  const setManualLocation = async (location: ManualLocation) => {
    const next = { ...settings, manualLocation: location };
    await savePrayerTimeSettings(next);
    setSettings(next);
    setCoords({ latitude: location.latitude, longitude: location.longitude });
    setPlace(location.label);
    setMessage(null);
    setLoading(false);
  };
  const clearManualLocation = async () => {
    const next = { ...settings, manualLocation: undefined };
    await savePrayerTimeSettings(next);
    setSettings(next);
    setCoords(null);
    setPlace(null);
    setRetryCount((value) => value + 1);
  };

  useEffect(() => {
    if (!settingsLoaded) return;
    let live = true;

    const load = async () => {
      if (settings.manualLocation) {
        setCoords({ latitude: settings.manualLocation.latitude, longitude: settings.manualLocation.longitude });
        setPlace(settings.manualLocation.label);
        setMessage(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setMessage(null);
      setCoords(null);
      setPlace(null);

      try {
        const servicesEnabled = await Location.hasServicesEnabledAsync();
        if (!servicesEnabled) {
          throw new Error('Turn on Location Services to get accurate prayer times for where you are.');
        }

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          throw new Error('Allow location access so Rihla can calculate prayer times for your area.');
        }

        const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (!live) return;

        setCoords({ latitude: location.coords.latitude, longitude: location.coords.longitude });

        try {
          const [address] = await Location.reverseGeocodeAsync(location.coords);
          if (live && address) {
            setPlace([address.city ?? address.subregion, address.country].filter(Boolean).join(', '));
          }
        } catch {
          // Reverse geocoding is a nice-to-have — the times still work without it.
        }

        setLoading(false);
      } catch (error) {
        if (live) {
          setCoords(null);
          setPlace(null);
          setMessage(error instanceof Error ? error.message : 'We could not read your location.');
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      live = false;
    };
  }, [retryCount, settingsLoaded, settings.manualLocation]);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  const times = useMemo(() => {
    if (!coords || !settingsLoaded) return null;
    const coordinates = new Coordinates(coords.latitude, coords.longitude);
    const params = CalculationMethod[method]();
    const calculated = new PrayerTimes(coordinates, now, params);
    return validPrayerTimes(calculated) ? calculated : null;
  }, [coords, method, now, settingsLoaded]);
  const nextPrayer = times && coords ? getNextPrayer(times, now, coords, method) : null;

  return {
    coords,
    place,
    loading,
    message: message ?? (coords && settingsLoaded && !times ? 'Prayer times cannot be calculated for this location and date. Please consult your local mosque.' : null),
    retry: () => setRetryCount((v) => v + 1),
    now,
    method,
    setMethod,
    manualLocation: settings.manualLocation ?? null,
    setManualLocation,
    clearManualLocation,
    jumuah: settings.jumuah,
    setJumuah,
    nextPrayer,
    times,
  };
}
