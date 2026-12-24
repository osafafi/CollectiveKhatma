/** npm run build:tafsir — preserve QuranEnc translations verbatim in mushaf order. */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { TAFSIR_EDITIONS } from '../src/content/quran/tafsir';
import type { QuranPage } from '../src/content/quran/types';

const root = join(import.meta.dirname, '..', 'public', 'quran');

interface Verse {
  sura: string;
  aya: string;
  translation: string;
}

async function fetchSurah(id: string, surah: number): Promise<Verse[]> {
  const url = `https://quranenc.com/api/v1/translation/sura/${id}/${surah}`;
  for (let attempt = 0; ; attempt++) {
    await sleep(attempt === 0 ? 150 : 1000 * 2 ** (attempt - 1));
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'DataFetcher/1.0' },
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const { result } = (await response.json()) as { result: Verse[] };
      if (!Array.isArray(result) || !result.length) throw new Error('Missing verses');
      return result;
    } catch (cause) {
      if (attempt === 4) throw new Error(`Failed to fetch ${url}`, { cause });
      console.warn(`Retrying ${id} surah ${surah}`, cause);
    }
  }
}

async function main(): Promise<void> {
  const pages = [];
  const expected = new Set<string>();
  for (let page = 1; page <= 604; page++) {
    const file = `${String(page).padStart(3, '0')}.json`;
    const data = JSON.parse(
      await readFile(join(root, 'pages', file), 'utf8'),
    ) as QuranPage;
    const keys = data.ayat.map(({ surah, ayah }) => `${surah}:${ayah}`);
    for (const key of keys) {
      if (expected.has(key)) throw new Error(`Duplicate mushaf key ${key}`);
      expected.add(key);
    }
    pages.push({ file, keys });
  }
  if (expected.size !== 6236) throw new Error('Incomplete mushaf');

  for (const { id, kind, folder } of TAFSIR_EDITIONS) {
    const texts = new Map<string, string>();
    for (let surah = 1; surah <= 114; surah++) {
      for (const { sura, aya, translation } of await fetchSurah(id, surah)) {
        const key = `${sura}:${aya}`;
        if (
          Number(sura) !== surah ||
          !expected.has(key) ||
          texts.has(key) ||
          typeof translation !== 'string'
        )
          throw new Error(`Invalid ${id} entry ${key}`);
        texts.set(key, translation);
      }
      if (surah % 10 === 0) console.log(`${id} surah ${surah}/114`);
    }
    const missing = [...expected].filter(
      (key) => !texts.has(key) || (kind === 'tafsir' && !texts.get(key)?.trim()),
    );
    if (missing.length) throw new Error(`${id} missing: ${missing.join(', ')}`);

    const dir = join(root, 'tafsir', folder);
    await mkdir(dir, { recursive: true });
    for (const { file, keys } of pages) {
      const path = join(dir, file);
      const json = JSON.stringify(
        Object.fromEntries(keys.map((key) => [key, texts.get(key)])),
      );
      if (!existsSync(path)) await writeFile(path, json, { flag: 'wx' });
      else if ((await readFile(path, 'utf8')) !== json)
        throw new Error(`${path} changed. Choose a new versioned folder in the catalog.`);
    }
    console.log(`${id}: ${pages.length} pages, ${texts.size} ayat`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
