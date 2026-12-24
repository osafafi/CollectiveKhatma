/** Ids are QuranEnc edition keys. Change folder whenever any output byte changes. */
export const TAFSIR_EDITIONS = [
  {
    id: 'arabic_moyassar',
    kind: 'tafsir',
    title: 'التفسير الميسر',
    credit:
      'مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة — موسوعة القرآن الكريم (QuranEnc.com)',
    version: '1.0.1',
    fetchedOn: '2026-12-24',
    folder: 'arabic_moyassar-v1.0.1',
  },
  {
    id: 'arabic_seraj',
    kind: 'words',
    title: 'السراج في بيان غريب القرآن',
    credit: 'موسوعة القرآن الكريم (QuranEnc.com)',
    version: '1.0.1',
    fetchedOn: '2026-12-24',
    folder: 'arabic_seraj-v1.0.1',
  },
] as const;

export type TafsirEditionId = (typeof TAFSIR_EDITIONS)[number]['id'];
export type TafsirPage = Readonly<Record<string, string>>;

export function tafsirPageUrl(editionId: TafsirEditionId, page: number): string {
  const edition = TAFSIR_EDITIONS.find(({ id }) => id === editionId);
  if (!edition) throw new Error(`Unknown edition: ${editionId}`);
  const file = `${String(page).padStart(3, '0')}.json`;
  return `${import.meta.env.BASE_URL}quran/tafsir/${edition.folder}/${file}`;
}

const pageCache = new Map<string, Promise<TafsirPage>>();

async function fetchPage(url: string): Promise<TafsirPage> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
  return (await response.json()) as TafsirPage;
}

export function getTafsirPage(
  editionId: TafsirEditionId,
  page: number,
): Promise<TafsirPage> {
  const url = tafsirPageUrl(editionId, page);
  let cached = pageCache.get(url);
  if (!cached) {
    cached = fetchPage(url).catch((error: unknown) => {
      // A first visit offline must be retryable when connectivity returns.
      pageCache.delete(url);
      throw error;
    });
    pageCache.set(url, cached);
  }
  return cached;
}

export interface WordMeaning {
  word: string;
  meaning: string;
}

/** Al-Siraj uses one entry per line. Keep the entire original if any line is unclear. */
export function splitWordMeanings(text: string): WordMeaning[] {
  if (!text) return [];
  const entries: WordMeaning[] = [];
  for (const line of text.split(/\r?\n/)) {
    const colon = line.indexOf(':');
    const word = line.slice(0, colon).trim();
    const meaning = line.slice(colon + 1).trim();
    if (colon < 1 || !word || !meaning) return [{ word: '', meaning: text }];
    entries.push({ word, meaning });
  }
  return entries;
}
