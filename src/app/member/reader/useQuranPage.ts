import { useEffect, useState } from 'react';
import { getPage, getSurahs } from '@/content/quran/loader';
import type { QuranPage, Surah } from '@/content/quran/types';

export type LoadedQuranPage =
  | { page: number; status: 'loading' }
  | { page: number; status: 'error' }
  | ReadyQuranPage;

interface ReadyQuranPage {
  page: number;
  status: 'ready';
  data: QuranPage;
  surahsById: ReadonlyMap<number, Surah>;
  firstSurah: Surah | undefined;
}

/**
 * The last few pages that finished loading, ready to hand back in the very
 * render that asks for them. A page that slid in as the swipe's neighbour is
 * here, so becoming the open page costs it no loading frame.
 */
const recent = new Map<number, ReadyQuranPage>();
const RECENT_PAGES = 12;

function remember(entry: ReadyQuranPage): ReadyQuranPage {
  const known = recent.get(entry.page);
  if (known) return known;
  recent.set(entry.page, entry);
  if (recent.size > RECENT_PAGES) recent.delete(recent.keys().next().value!);
  return entry;
}

/** Forget the remembered pages (tests start each case cold). */
export function resetRecentQuranPagesForTests(): void {
  recent.clear();
}

/**
 * Load one mushaf page with the surah table. Loading is derived from whether
 * the settled result matches the requested page, so the effect only calls
 * setState from its async callbacks. The `active` flag plus the page match are
 * the stale-navigation guard: a newer navigation always wins.
 *
 * The reader owns this (rather than the page body) so recitation can start
 * from the visible page synchronously inside the member's tap.
 */
export function useQuranPage(page: number): LoadedQuranPage {
  const [loaded, setLoaded] = useState<LoadedQuranPage | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([getPage(page), getSurahs()])
      .then(([data, surahs]) => {
        if (!active) return;
        const surahsById = new Map(
          surahs.map((surah): [number, Surah] => [surah.id, surah]),
        );
        const firstSurahId = data.surahIds[0];
        setLoaded(
          remember({
            page,
            status: 'ready',
            data,
            surahsById,
            firstSurah:
              firstSurahId === undefined ? undefined : surahsById.get(firstSurahId),
          }),
        );
      })
      .catch(() => {
        if (active) setLoaded({ page, status: 'error' });
      });
    return () => {
      active = false;
    };
  }, [page]);

  if (loaded && loaded.page === page) return loaded;
  return recent.get(page) ?? { page, status: 'loading' };
}
