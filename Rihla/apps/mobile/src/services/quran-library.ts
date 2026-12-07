import { collection, deleteDoc, doc, setDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

export type LastRead = { surahId: number; surahName: string; verseKey: string; ayah: number; updatedAt: number };
export type Bookmark = LastRead & { arabic: string; translation: string; savedAt: number };

function userId() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in to save your Quran library.');
  return uid;
}

export const lastReadRef = (uid: string) => doc(db, 'users', uid, 'quran', 'lastRead');
export const bookmarksRef = (uid: string) => collection(db, 'users', uid, 'bookmarks');

export function saveLastRead(value: LastRead) {
  return setDoc(lastReadRef(userId()), value);
}

export function saveBookmark(value: Bookmark) {
  return setDoc(doc(bookmarksRef(userId()), value.verseKey), value);
}

export function deleteBookmark(verseKey: string) {
  return deleteDoc(doc(bookmarksRef(userId()), verseKey));
}
