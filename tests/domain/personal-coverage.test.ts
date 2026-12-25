import { describe, expect, it } from 'vitest';
import { juzBlocks, personalCoverage } from '@/domain/personalCoverage';
import type { Assignment, RoundChunk, WirdCompletion } from '@/domain/types';

const empty = { memberId: 'me', assignments: [], cyclePages: [] };
const invalid = [0, -1, 605, 1.5, NaN, Infinity];

function chunk(
  round: number,
  pages: number[],
  status?: RoundChunk['status'],
): RoundChunk {
  return {
    round,
    pages,
    status,
    date: '2026-12-25',
    loosePages: pages,
    redistributedPages: [],
  };
}

const history: Assignment = {
  memberId: 'me',
  missedStreak: 0,
  doneByRound: { 2: 10, 4: 20, 5: 30 },
  rounds: [
    chunk(1, [1, 1, 604, ...invalid], 'completed'),
    chunk(2, [1]),
    chunk(3, [2], 'pending'),
    chunk(4, [3], 'released'),
    { ...chunk(5, [4]), released: true },
    chunk(6, [], 'completed'),
  ],
};

describe('personalCoverage', () => {
  it('counts each page once per completed chunk including legacy marks, excluding recalled pages and other members', () => {
    const { reads, covered, coveredCount, completedCycles } = personalCoverage({
      ...empty,
      assignments: [history, { ...history, memberId: 'other' }],
    });
    expect(reads).toEqual([2, ...Array<number>(602).fill(0), 1]);
    expect(covered).toEqual(Array<boolean>(604).fill(false));
    expect(coveredCount).toBe(0);
    expect(completedCycles).toBe(0);
  });

  it('adds each member Quran Wird once alongside khatma history', () => {
    const wird: WirdCompletion = {
      memberId: 'me',
      id: 'a',
      date: '2026-12-25',
      completedAt: 1,
      contentKind: 'quran',
      pages: [1, 1, 2, ...invalid],
    };
    const { reads } = personalCoverage({
      ...empty,
      assignments: [history],
      wirdCompletions: [
        wird,
        { ...wird, id: 'b' },
        { ...wird, id: 'c', memberId: 'other' },
        { ...wird, id: 'd', contentKind: 'dua', pages: [] },
      ],
    });
    expect(reads).toEqual([4, 2, ...Array<number>(601).fill(0), 1]);
  });

  it('uses unique valid current pages and floors missing history without adding it twice', () => {
    const result = personalCoverage({
      ...empty,
      assignments: [history],
      cyclePages: [2, 2, 604, ...invalid],
      completedCycles: 1.9,
    });
    expect(result.completedCycles).toBe(1);
    expect(result.coveredCount).toBe(2);
    expect(result.covered).toEqual([
      false,
      true,
      ...Array<boolean>(601).fill(false),
      true,
    ]);
    expect(result.reads).toEqual([2, 2, ...Array<number>(601).fill(1), 2]);
  });

  it('shows a stored set that holds every page as a finished personal khatma', () => {
    // Older app versions only add pages, so the set can sit at 604 until the
    // member's next finish starts it again.
    const all = Array.from({ length: 604 }, (_, index) => index + 1);
    const result = personalCoverage({ ...empty, cyclePages: all, completedCycles: 1 });
    expect(result.completedCycles).toBe(2);
    expect(result.coveredCount).toBe(0);
    expect(result.covered).toEqual(Array<boolean>(604).fill(false));
    expect(result.reads).toEqual(Array<number>(604).fill(2));
  });

  it.each([-2, NaN, Infinity])('treats %s cycles as zero', (completedCycles) => {
    const result = personalCoverage({ ...empty, completedCycles, cyclePages: [1] });
    expect(result.completedCycles).toBe(0);
    expect(result.reads.slice(0, 2)).toEqual([1, 0]);
  });
});

it('expands inclusive juz ranges in order, skipping missing and out-of-range juz', () => {
  expect(
    juzBlocks({ 30: [603, 604], 0: [1, 2], 1: [1, 3], 3: [42, 42], 31: [604, 604] }),
  ).toEqual([
    { juz: 1, pages: [1, 2, 3] },
    { juz: 3, pages: [42] },
    { juz: 30, pages: [603, 604] },
  ]);
});
