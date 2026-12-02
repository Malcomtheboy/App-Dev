import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { auth, db } from '@/services/firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { loadExperienceLevel, parseExperienceLevel, saveExperienceLevel, type ExperienceLevel } from '@/services/experience-level';

// The level picked in onboarding, which shapes what Home suggests, how the
// Learn tab is ordered, the Ask starters, and how the AI words its answers.
export function useExperienceLevel() {
  const [level, setLevelState] = useState<ExperienceLevel>('beginner');
  const [ready, setReady] = useState(false);

  const reload = useCallback(() => {
    let active = true;
    const uid = auth.currentUser?.uid;
    setLevelState('beginner');
    setReady(false);
    let received = false;
    loadExperienceLevel().then((value) => {
      if (active && !received && auth.currentUser?.uid === uid) { setLevelState(value); setReady(true); }
    });
    const unsubscribe = uid ? onSnapshot(doc(db, 'users', uid, 'settings', 'learning'), (snapshot) => {
      if (active && snapshot.exists() && auth.currentUser?.uid === uid) {
        received = true;
        setLevelState(parseExperienceLevel(snapshot.data().level));
        setReady(true);
      }
    }, () => {}) : () => {};
    return () => { active = false; unsubscribe(); };
  }, []);
  useFocusEffect(reload);

  const setLevel = useCallback((next: ExperienceLevel) => {
    const uid = auth.currentUser?.uid;
    void saveExperienceLevel(next).then(() => {
      if (auth.currentUser?.uid === uid) setLevelState(next);
    }).catch(() => Alert.alert('Could not save preference', 'Check your connection and try again.'));
  }, []);

  return { level, setLevel, ready };
}
