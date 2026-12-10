import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import { auth } from '@/services/firebase';
import { saveDhikrCount, subscribeAdhkarProgress, type DhikrProgressMap } from '@/services/adhkar';

export function useAdhkarProgress() {
  const [progress, setProgress] = useState<DhikrProgressMap>({});
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stopSnapshot = () => {};
    let generation = 0;
    const stopAuth = onAuthStateChanged(auth, user => {
      stopSnapshot();
      const current = ++generation;
      setProgress({}); setReady(false); setOffline(false); setError(null);
      if (!user) { setError('Sign in to sync your dhikr progress.'); return; }
      stopSnapshot = subscribeAdhkarProgress(user.uid, (next, fromCache) => {
        if (generation !== current || auth.currentUser?.uid !== user.uid) return;
        setProgress(next); setOffline(fromCache); setReady(true);
      }, () => {
        if (generation === current) { setError('Could not load your dhikr progress. Check your connection.'); setReady(false); }
      });
    });
    return () => { generation++; stopSnapshot(); stopAuth(); };
  }, []);

  const saveCount = (id: string, count: number) => saveDhikrCount(id, count);
  return { progress, ready, offline, error, saveCount };
}
