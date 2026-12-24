import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  getTafsirPage,
  splitWordMeanings,
  TAFSIR_EDITIONS,
  tafsirPageUrl,
  type TafsirPage,
} from '@/content/quran/tafsir';
import type { QuranPage } from '@/content/quran/types';
import { quranDatasetRoute } from '../../scripts/sw-routes';

const files = Array.from(
  { length: 604 },
  (_, i) => `${String(i + 1).padStart(3, '0')}.json`,
);

describe('committed QuranEnc editions', () => {
  it.each(TAFSIR_EDITIONS)(
    '$id follows the mushaf exactly, including empty strings',
    ({ folder, kind }) => {
      const dir = join('public/quran/tafsir', folder);
      expect(readdirSync(dir).sort()).toEqual(files);
      const seen = new Set<string>();
      for (const file of files) {
        const { ayat } = JSON.parse(
          readFileSync(join('public/quran/pages', file), 'utf8'),
        ) as QuranPage;
        const raw = readFileSync(join(dir, file), 'utf8');
        const page = JSON.parse(raw) as TafsirPage;
        expect(raw).toBe(JSON.stringify(page));
        expect(Object.keys(page), file).toEqual(
          ayat.map(({ surah, ayah }) => `${surah}:${ayah}`),
        );
        for (const [key, text] of Object.entries(page)) {
          expect(typeof text, key).toBe('string');
          if (kind === 'tafsir') expect(text.trim(), key).not.toBe('');
          seen.add(key);
        }
      }
      expect(seen.size).toBe(6236);
    },
  );
});

describe('tafsir page loader', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('uses the deployed base and immutable runtime cache route', () => {
    const base = '/CollectiveKhatma/';
    vi.stubEnv('BASE_URL', base);
    for (const { id, folder } of TAFSIR_EDITIONS) {
      const url = tafsirPageUrl(id, 7);
      expect(url).toBe(`${base}quran/tafsir/${folder}/007.json`);
      expect(quranDatasetRoute(base).test(url)).toBe(true);
    }
  });

  it('shares in-flight and resolved requests only for the same edition and page', async () => {
    const request = vi.fn(async () => Response.json({ '1:1': 'text' }));
    vi.stubGlobal('fetch', request);
    const first = getTafsirPage('arabic_moyassar', 1);
    expect(getTafsirPage('arabic_moyassar', 1)).toBe(first);
    await expect(first).resolves.toEqual({ '1:1': 'text' });
    expect(getTafsirPage('arabic_moyassar', 1)).toBe(first);
    await getTafsirPage('arabic_seraj', 1);
    await getTafsirPage('arabic_moyassar', 2);
    expect(request).toHaveBeenCalledTimes(3);
    expect(request).toHaveBeenCalledWith(tafsirPageUrl('arabic_seraj', 1));
  });

  it('reports the URL and status, then allows retry after HTTP and network errors', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(Response.json({}));
    vi.stubGlobal('fetch', request);
    const load = () => getTafsirPage('arabic_seraj', 604);
    await expect(load()).rejects.toThrow(
      `Failed to load ${tafsirPageUrl('arabic_seraj', 604)}: 503`,
    );
    await expect(load()).rejects.toThrow('offline');
    await expect(load()).resolves.toEqual({});
  });
});

describe('Al-Siraj word meanings', () => {
  it('handles empty 2:3 and both phrases of 2:7', () => {
    expect(splitWordMeanings('')).toEqual([]);
    expect(splitWordMeanings('خَتَمَ اللهُ: طَبَعَ اللهُ.\nغِشَاوَةٌ: غِطَاءٌ.')).toEqual(
      [
        { word: 'خَتَمَ اللهُ', meaning: 'طَبَعَ اللهُ.' },
        { word: 'غِشَاوَةٌ', meaning: 'غِطَاءٌ.' },
      ],
    );
  });

  it('preserves the colon inside the first definition of 1:2', () => {
    expect(
      splitWordMeanings('رَبِّ: الرَّبُّ: المُرَبِّي لِخَلْقِهِ بِنِعَمِهِ.'),
    ).toEqual([
      { word: 'رَبِّ', meaning: 'الرَّبُّ: المُرَبِّي لِخَلْقِهِ بِنِعَمِهِ.' },
    ]);
  });

  it('returns the complete input when even one line is malformed', () => {
    const raw = 'غِشَاوَةٌ: غِطَاءٌ.\n  غِشَاوَةٌ  ';
    expect(splitWordMeanings(raw)).toEqual([{ word: '', meaning: raw }]);
  });
});
