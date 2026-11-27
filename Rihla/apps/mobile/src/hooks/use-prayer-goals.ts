import { onAuthStateChanged } from 'firebase/auth';
import { documentId, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { auth } from '@/services/firebase';
import { addDays, dateKey, startOfWeek } from '@/services/date-key';
import { goalsRef, initialGoals, type Goal } from '@/services/goals';
import { prayerLogRef, type DayLog, type PrayerLog } from '@/services/prayer-log';

export function usePrayerGoals() {
  const [log, setLog] = useState<PrayerLog>({});
  const [goals, setGoals] = useState<Goal[]>([]);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stopPrayer = () => {};
    let stopGoals = () => {};
    let generation = 0;
    const stopAuth = onAuthStateChanged(auth, user => {
      generation++;
      const current = generation;
      stopPrayer(); stopGoals();
      setLog({}); setGoals([]); setReady(false); setError(null); setOffline(false);
      if (!user) return;
      const from = dateKey(addDays(startOfWeek(new Date()), -7));
      const prayers = query(prayerLogRef(user.uid), orderBy(documentId()), where(documentId(), '>=', from));
      stopPrayer = onSnapshot(prayers, { includeMetadataChanges: true }, snapshot => {
        if (generation !== current) return;
        setOffline(snapshot.metadata.fromCache);
        setLog(Object.fromEntries(snapshot.docs.map(item => [item.id, item.data() as DayLog])));
      }, () => { if (generation === current) setError('Could not load your prayers. Check your connection.'); });
      stopGoals = onSnapshot(goalsRef(user.uid), snapshot => {
        if (generation !== current) return;
        const saved = snapshot.docs.map(item => item.data() as Goal);
        const savedIds = new Set(saved.map(goal => goal.id));
        setGoals([...saved.filter(goal => !initialGoals.some(initial => initial.id === goal.id)), ...initialGoals.map(goal => savedIds.has(goal.id) ? saved.find(item => item.id === goal.id)! : goal)]);
        setReady(true);
      }, () => { if (generation === current) { setError('Could not load your goals. Check your connection.'); setReady(true); } });
    });
    return () => { generation++; stopAuth(); stopPrayer(); stopGoals(); };
  }, []);
  return { log, goals, ready, offline, error };
}
