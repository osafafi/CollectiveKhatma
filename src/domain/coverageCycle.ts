/**
 * A member's personal khatma: the different pages they have read since they
 * last covered the whole Quran. `Person.completedPages` holds those pages and
 * `Person.coverageCycles` counts the times the set has been completed. The
 * distribution planner reads the set to hand each reader pages that are new
 * to them, and the personal page draws it.
 *
 * Pure: the data layer applies {@link advanceCoverage} inside the transaction
 * that records a finish.
 */
import { QURAN_TOTAL_PAGES } from './quranPages';

/** What the roster document stores about a member's personal khatma. */
export interface CoverageState {
  completedPages: readonly number[];
  coverageCycles?: number | undefined;
}

export interface CoverageAdvance {
  /** The current personal khatma after the finish, ascending. */
  completedPages: number[];
  /** Whole personal khatmas completed, this finish included. */
  coverageCycles: number;
  /** True when this finish began a new personal khatma. */
  startedNewCycle: boolean;
}

const isQuranPage = (page: number) =>
  Number.isInteger(page) && page >= 1 && page <= QURAN_TOTAL_PAGES;

const pageSet = (pages: readonly number[]) => new Set(pages.filter(isQuranPage));

const ascending = (pages: Iterable<number>) => [...pages].sort((a, b) => a - b);

/** Completed personal khatmas as stored: a whole number, never negative. */
export function coverageCycleCount(cycles: number | undefined): number {
  return typeof cycles === 'number' && Number.isFinite(cycles)
    ? Math.max(0, Math.floor(cycles))
    : 0;
}

/**
 * The pages a member still has behind them in the personal khatma they are
 * reading now. A full set is a finished personal khatma that has not been
 * started again yet (older app versions only ever add pages): every page is
 * new to that reader again, so it counts as empty.
 */
export function currentCyclePages(completedPages: readonly number[]): Set<number> {
  const pages = pageSet(completedPages);
  return pages.size >= QURAN_TOTAL_PAGES ? new Set() : pages;
}

/**
 * Record that a member finished reading `finished`.
 *
 * - The pages join the current personal khatma.
 * - When they bring it to all 604 pages, the personal khatma is complete: the
 *   count goes up by one and a new one begins. Pages of this finish that the
 *   member had already read count toward the new one, because they were read
 *   again after the old one already held them.
 * - A set that was already full (see {@link currentCyclePages}) is counted as
 *   complete now, and this finish is the start of the next one.
 */
export function advanceCoverage(
  state: CoverageState,
  finished: readonly number[],
): CoverageAdvance {
  const before = pageSet(state.completedPages);
  const read = pageSet(finished);
  const cycles = coverageCycleCount(state.coverageCycles);
  if (read.size === 0) {
    return {
      completedPages: ascending(before),
      coverageCycles: cycles,
      startedNewCycle: false,
    };
  }
  if (before.size >= QURAN_TOTAL_PAGES) {
    return {
      completedPages: ascending(read),
      coverageCycles: cycles + 1,
      startedNewCycle: true,
    };
  }
  const union = new Set([...before, ...read]);
  if (union.size < QURAN_TOTAL_PAGES) {
    return {
      completedPages: ascending(union),
      coverageCycles: cycles,
      startedNewCycle: false,
    };
  }
  return {
    completedPages: ascending([...read].filter((page) => before.has(page))),
    coverageCycles: cycles + 1,
    startedNewCycle: true,
  };
}

/**
 * How far a member has read through the Quran on their own, for ranking
 * readers against each other: whole personal khatmas first, then the pages of
 * the current one.
 */
export function coverageRank(state: CoverageState): number {
  return (
    coverageCycleCount(state.coverageCycles) * QURAN_TOTAL_PAGES +
    pageSet(state.completedPages).size
  );
}
