import { describe, expect, it } from 'vitest';
import {
  advanceCoverage,
  coverageCycleCount,
  coverageRank,
  currentCyclePages,
} from '@/domain/coverageCycle';

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);
const ALL = range(1, 604);

describe('currentCyclePages', () => {
  it('is the set of different pages read so far', () => {
    expect([...currentCyclePages([5, 3, 5, 4])].sort()).toEqual([3, 4, 5]);
  });

  it('ignores anything that is not a page of the mushaf', () => {
    expect([...currentCyclePages([0, 1, 604, 605, 2.5, -3, Number.NaN])]).toEqual([
      1, 604,
    ]);
  });

  it('is empty once every page is in: the next personal khatma has not begun', () => {
    expect(currentCyclePages(ALL).size).toBe(0);
    expect(currentCyclePages(range(1, 603)).size).toBe(603);
  });
});

describe('advanceCoverage', () => {
  it('adds new pages to the current personal khatma', () => {
    expect(
      advanceCoverage({ completedPages: [3, 1], coverageCycles: 2 }, [2, 3, 9]),
    ).toEqual({
      completedPages: [1, 2, 3, 9],
      coverageCycles: 2,
      startedNewCycle: false,
    });
  });

  it('treats a missing count as zero and a finish of nothing as no change', () => {
    expect(advanceCoverage({ completedPages: [7, 7, 4] }, [])).toEqual({
      completedPages: [4, 7],
      coverageCycles: 0,
      startedNewCycle: false,
    });
  });

  it('completes the personal khatma on its last missing page and starts again empty', () => {
    expect(advanceCoverage({ completedPages: range(1, 603) }, [604])).toEqual({
      completedPages: [],
      coverageCycles: 1,
      startedNewCycle: true,
    });
  });

  it('carries the pages read again in that finish into the new personal khatma', () => {
    // 600–604 were missing. Finishing 596–604 completes the khatma with
    // 600–604; 596–599 had been read before, so this was their second read.
    expect(
      advanceCoverage(
        { completedPages: range(1, 599), coverageCycles: 3 },
        range(596, 604),
      ),
    ).toEqual({
      completedPages: range(596, 599),
      coverageCycles: 4,
      startedNewCycle: true,
    });
  });

  it('counts a set that was left full, and starts the next one with this finish', () => {
    // An older app version only ever adds pages, so the set can sit at 604.
    expect(advanceCoverage({ completedPages: ALL }, [10, 11, 12])).toEqual({
      completedPages: [10, 11, 12],
      coverageCycles: 1,
      startedNewCycle: true,
    });
  });

  it('can complete a whole personal khatma in one finish', () => {
    expect(advanceCoverage({ completedPages: [] }, ALL)).toEqual({
      completedPages: [],
      coverageCycles: 1,
      startedNewCycle: true,
    });
  });

  it('reaches 604 pages exactly once per pass, whatever the order of the reads', () => {
    let state: { completedPages: number[]; coverageCycles: number } = {
      completedPages: [],
      coverageCycles: 0,
    };
    let reads = 0;
    // Chunks of 7 that walk the Quran with a stride of 5: plenty of repeats.
    for (let start = 1; state.coverageCycles < 3; start = ((start + 4) % 604) + 1) {
      const pages = range(start, Math.min(604, start + 6));
      reads += pages.length;
      const next = advanceCoverage(state, pages);
      // A new khatma never begins with more pages than the finish that began it.
      if (next.startedNewCycle) {
        expect(next.completedPages.length).toBeLessThanOrEqual(pages.length);
      } else expect(next.completedPages.length).toBeLessThan(604);
      state = next;
    }
    // Three whole khatmas cannot take fewer reads than three times the Quran.
    expect(reads).toBeGreaterThanOrEqual(3 * 604);
  });
});

describe('coverageCycleCount and coverageRank', () => {
  it('reads the stored count defensively', () => {
    expect(coverageCycleCount(undefined)).toBe(0);
    expect(coverageCycleCount(-2)).toBe(0);
    expect(coverageCycleCount(2.9)).toBe(2);
    expect(coverageCycleCount(Number.NaN)).toBe(0);
  });

  it('ranks whole personal khatmas above any number of pages in the current one', () => {
    const second = coverageRank({ completedPages: [1, 2, 3], coverageCycles: 1 });
    const first = coverageRank({ completedPages: range(1, 603) });
    expect(second).toBe(607);
    expect(first).toBe(603);
    expect(second).toBeGreaterThan(first);
  });
});
