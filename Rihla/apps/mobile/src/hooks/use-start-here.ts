import { onAuthStateChanged } from 'firebase/auth';
import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { auth, db } from '@/services/firebase';
import type { StartTopic } from '@/data/start-here';

export function useStartHere() {
  const [completed, setCompleted] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stop = () => {};
    let generation = 0;
    const stopAuth = onAuthStateChanged(auth, user => {
      stop();
      const current = ++generation;
      setCompleted([]); setReady(false); setOffline(false); setError(null);
      if (!user) { setError('Sign in to save and view your learning progress.'); return; }
      stop = onSnapshot(collection(db, 'users', user.uid, 'startHere'), { includeMetadataChanges: true }, snapshot => {
        if (generation !== current || auth.currentUser?.uid !== user.uid) return;
        setCompleted(snapshot.docs.map(item => item.id));
        setOffline(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites);
        setReady(true);
      }, () => {
        if (generation === current) { setError('Could not load your progress. Check your connection and try again.'); setReady(false); }
      });
    });
    return () => { generation++; stop(); stopAuth(); };
  }, [attempt]);

  const toggle = (id: StartTopic['id']) => {
    const uid = auth.currentUser?.uid;
    if (!uid || !ready) return;
    const reference = doc(db, 'users', uid, 'startHere', id);
    const write = completed.includes(id) ? deleteDoc(reference) : setDoc(reference, { completed: true });
    void write.catch(() => Alert.alert('Progress not saved', 'Check your connection and try again.'));
  };
  return { completed, ready, offline, error, toggle, retry: () => setAttempt(value => value + 1) };
}
