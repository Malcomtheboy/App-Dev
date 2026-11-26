import { apiJson } from './http';

export async function getQuranChapters() {
  return apiJson<any[]>('/api/quran/chapters');
}

export async function getSurahVerses(id: number) {
  return apiJson<any>(`/api/quran/chapters/${id}/verses`);
}

export async function getVerseAudio(verseKey: string, reciterId = '7') {
  const data = await apiJson<any>(`/api/quran/verses/${verseKey}/audio?reciter=${reciterId}`);
  const audio = data.audioFiles?.[0];

  if (!audio) return undefined;

  if (audio.url?.startsWith('//')) return `https:${audio.url}`;

  return audio.audioUrl ?? audio.url;
}

export async function getRecitations() {
  return apiJson<any>('/api/quran/recitations');
}
