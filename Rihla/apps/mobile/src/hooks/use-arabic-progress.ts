import { onAuthStateChanged } from 'firebase/auth';
import { collection, deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { auth, db } from '@/services/firebase';
import { recordActivity } from '@/services/progress-stats';

export type ArabicCategory = 'letters' | 'harakat' | 'words' | 'sentences';
export type ArabicProgress = Record<ArabicCategory, number[]>;
const empty = (): ArabicProgress => ({ letters: [], harakat: [], words: [], sentences: [] });
const categories: ArabicCategory[] = ['letters', 'harakat', 'words', 'sentences'];

export function useArabicProgress() {
  const [items, setItems] = useState<ArabicProgress>(empty);
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let stop = () => {};
    let generation = 0;
    const unsubscribe = onAuthStateChanged(auth, user => {
      stop();
      const current = ++generation;
      setItems(empty()); setReady(false); setOffline(false); setError(null);
      if (!user) return;
      stop = onSnapshot(collection(db, 'users', user.uid, 'arabicProgress'), { includeMetadataChanges: true }, snapshot => {
        if (generation !== current || auth.currentUser?.uid !== user.uid) return;
        const next = empty();
        snapshot.docs.forEach(item => {
          const data = item.data();
          if (categories.includes(data.category) && Number.isSafeInteger(data.id) && data.id >= 0) {
            next[data.category as ArabicCategory].push(data.id);
          }
        });
        setItems(next);
        setOffline(snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites);
        setReady(true);
      }, () => {
        if (generation !== current) return;
        setError('Could not load Arabic progress. Check your connection.');
        setReady(false);
      });
    });
    return () => { generation++; stop(); unsubscribe(); };
  }, []);

  const toggle = (category: ArabicCategory, id: number) => {
    const uid = auth.currentUser?.uid;
    if (!uid || !ready) return;
    const reference = doc(db, 'users', uid, 'arabicProgress', `${category}_${id}`);
    const removing = items[category].includes(id);
    const write = removing ? deleteDoc(reference) : setDoc(reference, { category, id });
    void write.then(() => {
      if (!removing && auth.currentUser?.uid === uid) void recordActivity().catch(() => Alert.alert('Activity not saved', 'Check your connection and try again.'));
    }).catch(() => Alert.alert('Progress not saved', 'Check your connection and try again.'));
  };
  return { items, ready, offline, error, toggle };
}
