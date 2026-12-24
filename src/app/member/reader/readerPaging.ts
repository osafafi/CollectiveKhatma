import { getPage } from '@/content/quran/loader';
import { TOTAL_QURAN_PAGES } from '@/app/persistence';

/**
 * Pure paging helpers shared by the two React mushaf readers. Kept in a plain
 * module (not the component file) so fast refresh stays component-only.
 */

export const TOTAL_PAGES = TOTAL_QURAN_PAGES;

/** Clamp any page number into the readable mushaf range. */
export function clampPage(page: number): number {
  return Math.max(1, Math.min(TOTAL_PAGES, Math.round(page)));
}

/** True for a whole page number inside the readable mushaf range. */
export function isReadablePage(page: number): boolean {
  return Number.isInteger(page) && page >= 1 && page <= TOTAL_PAGES;
}

/** Clamp an index into a page list, mirroring the legacy reader. */
export function clampIndex(index: number, length: number): number {
  return Math.max(0, Math.min(length - 1, index));
}

/**
 * Where a page list opens: the first candidate page that is still in the list,
 * else its first page. A page that is no longer assigned never wins.
 */
export function openingIndex(
  pages: readonly number[],
  candidates: readonly (number | null | undefined)[],
): number {
  for (const candidate of candidates) {
    const index = candidate == null ? -1 : pages.indexOf(candidate);
    if (index !== -1) return index;
  }
  return 0;
}

/** Warm the neighbouring pages so prev/next feels instant (loader caches). */
export function prefetchNeighbors(pages: readonly number[], index: number): void {
  const current = pages[index] ?? 1;
  void getPage(pages[index + 1] ?? current);
  void getPage(pages[index - 1] ?? current);
}

/** Which side of the open mushaf a page lies on. */
export type MushafSide = 'right' | 'left';

/**
 * The Madinah mushaf opens right to left with Al-Fatiha on a right-hand page,
 * so every odd page is a right-hand page and every even page a left-hand one.
 */
export function mushafSide(page: number): MushafSide {
  return page % 2 === 1 ? 'right' : 'left';
}

/** Most page-edge lines the reader draws beside a page. */
export const MAX_PAGE_EDGE_LINES = 6;

/**
 * How thick the stack of leaves looks on a page's outer side. Under a
 * right-hand page lie the leaves already turned; under a left-hand page, the
 * leaves still to come. So the right stack grows and the left stack shrinks as
 * the reading advances, the way the book feels in the hand. Never below one
 * line: the edge is also what tells the two sides apart.
 */
export function pageEdgeLines(page: number): number {
  const clamped = clampPage(page);
  const leavesUnder =
    mushafSide(clamped) === 'right' ? (clamped - 1) / 2 : (TOTAL_PAGES - clamped) / 2;
  const mostLeaves = (TOTAL_PAGES - 2) / 2;
  return 1 + Math.round((leavesUnder / mostLeaves) * (MAX_PAGE_EDGE_LINES - 1));
}
