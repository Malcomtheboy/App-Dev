import { apiJson } from './http';

export type HadithCollection = { key: string; name: string };
export type HadithSection = { number: number; title: string; hadithCount: number; firstHadith: number; lastHadith: number };
export type HadithItem = { hadithnumber: number; arabicnumber?: number | string; text: string; grades: unknown[]; reference: { book: number; hadith: number } };
export type HadithSectionDetail = { number: number; title: string; hadiths: HadithItem[] };

export type HadithHit = { collection: string; collectionName: string; number: number; section: number; excerpt: string };
export type HadithSearchResult = { query: string; total: number; results: HadithHit[] };

// The first request for a collection makes the server download and cache it
// (Bukhari is large), so these get a longer allowance than ordinary calls.
const FIRST_LOAD_MS = 40_000;

export async function searchHadith(query: string): Promise<HadithSearchResult> {
  return apiJson<HadithSearchResult>(`/api/hadith/search?q=${encodeURIComponent(query)}`, {}, FIRST_LOAD_MS);
}

export async function getHadithCollections(): Promise<HadithCollection[]> {
  return apiJson<HadithCollection[]>('/api/hadith/collections');
}

export async function getHadithSections(collection: string): Promise<HadithSection[]> {
  return apiJson<HadithSection[]>(`/api/hadith/${collection}/sections`, {}, FIRST_LOAD_MS);
}

export async function getHadithSection(collection: string, sectionNumber: number): Promise<HadithSectionDetail> {
  return apiJson<HadithSectionDetail>(`/api/hadith/${collection}/sections/${sectionNumber}`, {}, FIRST_LOAD_MS);
}
