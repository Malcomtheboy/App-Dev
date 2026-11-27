import { onAuthStateChanged } from 'firebase/auth';
import { onSnapshot } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { auth } from '@/services/firebase';
import { bookmarksRef, lastReadRef, type Bookmark, type LastRead } from '@/services/quran-library';

// Listeners are replaced and the previous account's data is cleared on sign-out
// or account changes. Firestore applies pending writes to its in-memory view.
export function useQuranLibrary() {
  const [lastRead, setLastRead] = useState<LastRead | null>(null);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let stopRead = () => {};
    let stopBookmarks = () => {};
    const stopAuth = onAuthStateChanged(auth, user => {
      stopRead();
      stopBookmarks();
      setLastRead(null);
      setBookmarks([]);
      setError(null);
      setOffline(false);
      setLoading(!!user);
      if (!user) return;
      stopRead = onSnapshot(lastReadRef(user.uid), snapshot => {
        setLastRead(snapshot.exists() ? snapshot.data() as LastRead : null);
      }, () => setError('Could not load your reading position. Check your connection.'));
      stopBookmarks = onSnapshot(bookmarksRef(user.uid), { includeMetadataChanges: true }, snapshot => {
        setOffline(snapshot.metadata.fromCache);
        setBookmarks(snapshot.docs.map(item => item.data() as Bookmark).sort((a, b) => b.savedAt - a.savedAt));
        setLoading(false);
      }, () => {
        setError('Could not load your bookmarks. Check your connection.');
        setLoading(false);
      });
    });
    return () => { stopAuth(); stopRead(); stopBookmarks(); };
  }, []);
  return { lastRead, bookmarks, error, loading, offline };
}
