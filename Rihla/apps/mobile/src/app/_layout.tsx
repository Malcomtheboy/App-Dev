import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '@/services/firebase';
import { cancelAllReminders } from '@/services/notifications';
import { shouldClearReminders } from '@/services/storage-scope';
import { ThemeProvider } from '@/theme/theme-context';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const router = useRouter();
  const segments = useSegments();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  // Reminders are scheduled on the phone, so they must not outlive the account
  // that set them: clear them on sign-out and when another account signs in.
  // (Each account's own reminders are re-scheduled from its saved settings.)
  const lastUid = useRef<string | null | undefined>(undefined);
  useEffect(
    () =>
      onAuthStateChanged(auth, (next) => {
        const nextUid = next?.uid ?? null;
        if (shouldClearReminders(lastUid.current, nextUid)) void cancelAllReminders();
        lastUid.current = nextUid;
        setUser(next);
      }),
    []
  );

  useEffect(() => {
    if (user === undefined) return;

    const currentRoute: string | undefined = segments[0];
    const isInTabs = currentRoute === '(tabs)' || currentRoute === 'home' || currentRoute === 'quran-hadith' || currentRoute === 'chat'
      || currentRoute === 'progress' || currentRoute === 'profile' || currentRoute === 'qibla' || currentRoute === 'prayer-times' || currentRoute === 'start-here' || currentRoute === 'adhkar';
    const isAuthRoute = !currentRoute || currentRoute === 'login' || currentRoute === 'register' || currentRoute === 'onboarding';

    if (!user && isInTabs) {
      router.replace('/login');
    } else if (user && isAuthRoute) {
      router.replace('/home');
    }
  }, [router, segments, user]);

  return (
    <ThemeProvider>
      <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="login" />
        <Stack.Screen name="register" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="start-here" />
        <Stack.Screen name="adhkar" />
        <Stack.Screen name="qibla" />
        <Stack.Screen name="prayer-times" />
      </Stack>
    </ThemeProvider>
  );
}
