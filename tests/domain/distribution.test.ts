import { describe, expect, it } from 'vitest';
import {
  planDistribution,
  recallLoosePagesFromAssignment,
  recallLoosePagesForRedistribution,
  releaseChunk,
  takeChunk,
  warningLevel,
  type DistributionInput,
  type DistributionKhatmaState,
  type DistributionMember,
} from '@/domain/distribution';
import { buildPageUnitMaps, requiredCapacity } from '@/domain/assignment';
import type { Assignment, MemberCapacity, RoundChunk } from '@/domain/types';

const cap = (pages = 0, surahs = 0, juz = 0): MemberCapacity => ({ pages, surahs, juz });

const range = (a: number, b: number): number[] => {
  const out: number[] = [];
  for (let p = a; p <= b; p++) out.push(p);
  return out;
};

function member(id: string, pages = 2, enabled = true): DistributionMember {
  return { id, capacity: cap(pages), completedPages: [], enabled };
}

function memberCap(
  id: string,
  capacity: MemberCapacity,
  enabled = true,
): DistributionMember {
  return { id, capacity, completedPages: [], enabled };
}

function coveredMember(
  id: string,
  pages: number,
  completedPages: number[],
  enabled = true,
): DistributionMember {
  return { id, capacity: cap(pages), completedPages, enabled };
}

function chunk(round: number, pages: number[], released?: true): RoundChunk {
  return {
    round,
    date: `2026-07-0${round}`,
    pages,
    loosePages: [...pages],
    redistributedPages: [],
    ...(released ? { released } : {}),
  };
}

function assignment(
  memberId: string,
  rounds: RoundChunk[] = [],
  doneByRound: Record<number, number> = {},
  missedStreak = 0,
): Assignment {
  return { memberId, rounds, doneByRound, missedStreak };
}

function khatma(
  id: string,
  remainingPages: number[],
  roundCount: number,
  assignments: Assignment[],
  seriesNumber = 1,
): DistributionKhatmaState {
  return { id, seriesNumber, remainingPages, roundCount, assignments };
}

function input(overrides: Partial<DistributionInput>): DistributionInput {
  return {
    khatmas: [],
    members: [],
    newKhatmaPool: Array.from({ length: 20 }, (_, i) => i + 101),
    newKhatmaSeriesNumber: 2,
    ...overrides,
  };
}

/** The chunk planned for one member (there is at most one per round). */
function chunkFor(plan: ReturnType<typeof planDistribution>, memberId: string) {
  return plan.chunks.find((c) => c.memberId === memberId);
}

// Synthetic Quran maps including the real final-Juz span (pages 582..604).
const units = buildPageUnitMaps(
  { 1: [1, 1], 2: [2, 4], 3: [5, 7] },
  { 1: [1, 21], 2: [22, 41], 30: [582, 604] },
);

describe('warningLevel', () => {
  it('maps streaks to none / yellow / red', () => {
    expect(warningLevel(0)).toBe('none');
    expect(warningLevel(1)).toBe('yellow');
    expect(warningLevel(2)).toBe('red');
    expect(warningLevel(5)).toBe('red');
  });
});

describe('takeChunk', () => {
  it('takes loose pages off the front', () => {
    const pool = range(1, 10);
    expect(takeChunk(pool, cap(2))).toEqual([1, 2, 3, 4]);
    expect(pool).toEqual(range(5, 10));
  });

  it('is additive: pages plus a specific surah (by id)', () => {
    const pool = range(1, 7);
    expect(takeChunk(pool, cap(1, 2, 0), units)).toEqual([1, 2, 3, 4]); // page 1 + surah 2 (2-4)
    expect(pool).toEqual([5, 6, 7]);
  });

  it('pulls selected Juz 30 from the end of the Quran pool', () => {
    const pool = range(1, 604);
    expect(takeChunk(pool, cap(0, 0, 30), units)).toEqual(range(582, 604));
    expect(pool).toEqual(range(1, 581));
  });

  it('returns a short chunk when the pool drains', () => {
    const pool = range(1, 3);
    expect(takeChunk(pool, cap(5))).toEqual([1, 2, 3]);
    expect(pool).toEqual([]);
  });

  it('pulls a specific surah from the middle of the pool', () => {
    const pool = range(1, 7);
    expect(takeChunk(pool, cap(0, 3, 0), units)).toEqual([5, 6, 7]); // surah 3 = pages 5-7
    expect(pool).toEqual([1, 2, 3, 4]);
  });

  it('serves only the in-pool pages of a specific surah', () => {
    const pool = [3, 4, 5, 6, 7]; // pages 1-2 already served; surah 2 = pages 2-4
    expect(takeChunk(pool, cap(0, 2, 0), units)).toEqual([3, 4]);
    expect(pool).toEqual([5, 6, 7]);
  });

  it('skips surah/juz portions when no page→unit map is supplied', () => {
    const pool = range(1, 7);
    expect(takeChunk(pool, cap(1, 2, 0))).toEqual([1, 2, 3]);
    expect(pool).toEqual(range(4, 7));
  });
});

describe('buildPageUnitMaps / requiredCapacity', () => {
  it('attributes a shared boundary page to the later surah', () => {
    const u = buildPageUnitMaps({ 1: [1, 2], 2: [2, 3] }, {});
    expect(u.surah[1]).toBe(1);
    expect(u.surah[2]).toBe(2);
    expect(u.surah[3]).toBe(2);
  });

  it('requires an explicit capacity for every khatma member', () => {
    expect(requiredCapacity({ id: 'k1', capacities: { m1: cap(3) } }, 'm1')).toEqual(
      cap(3),
    );
    expect(() => requiredCapacity({ id: 'k1', capacities: {} }, 'm1')).toThrow(
      'Khatma k1 is missing capacity for member m1',
    );
  });
});

describe('planDistribution — serving', () => {
  it('serves contiguous front-of-pool chunks in roster order', () => {
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', range(1, 10), 0, [assignment('a'), assignment('b')])],
        members: [member('a', 2), member('b', 3)],
      }),
    );
    expect(chunkFor(plan, 'a')).toEqual({
      khatmaId: 'k1',
      memberId: 'a',
      round: 1,
      pages: [1, 2, 3, 4],
      loosePages: [1, 2, 3, 4],
    });
    expect(chunkFor(plan, 'b')).toEqual({
      khatmaId: 'k1',
      memberId: 'b',
      round: 1,
      pages: [5, 6, 7],
      loosePages: [5, 6, 7],
    });
    expect(plan.streaks).toEqual({});
    expect(plan.completions).toEqual([]);
    expect(plan.khatmaUpdates).toEqual([
      { khatmaId: 'k1', remainingPages: range(8, 10), roundCount: 1 },
    ]);
    expect(plan.rollover).toBeUndefined();
  });

  it('redistributes inside the current round without rollover', () => {
    const plan = planDistribution(
      input({
        khatmas: [
          khatma('k1', [1, 2], 4, [
            assignment('a', [chunk(4, [3, 4], true)]),
            assignment('b', [chunk(4, [5, 6], true)]),
          ]),
        ],
        members: [member('a', 2), member('b', 2)],
        newKhatmaPool: [1, 2, 3, 4],
        mode: 'redistribution',
      }),
    );

    expect(plan.chunks).toEqual([
      {
        khatmaId: 'k1',
        memberId: 'a',
        round: 4,
        pages: [1, 2],
        loosePages: [1, 2],
      },
    ]);
    expect(plan.khatmaUpdates).toEqual([
      { khatmaId: 'k1', remainingPages: [], roundCount: 4 },
    ]);
    expect(plan.rollover).toBeUndefined();
  });

  it('gives a reader their selected Juz number', () => {
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', range(1, 604), 0, [assignment('m1')])],
        members: [memberCap('m1', cap(0, 0, 30))],
        newKhatmaPool: range(1, 604),
        unitOfPage: units,
      }),
    );
    expect(chunkFor(plan, 'm1')).toEqual({
      khatmaId: 'k1',
      memberId: 'm1',
      round: 1,
      pages: range(582, 604),
      loosePages: [],
    });
    expect(plan.khatmaUpdates[0]).toEqual({
      khatmaId: 'k1',
      remainingPages: range(1, 581),
      roundCount: 1,
    });
  });

  it('serves an additive pages-plus-surah capacity', () => {
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', range(1, 7), 0, [assignment('m1')])],
        members: [memberCap('m1', cap(1, 2, 0))],
        unitOfPage: units,
      }),
    );
    expect(chunkFor(plan, 'm1')?.pages).toEqual([1, 2, 3, 4]);
    expect(chunkFor(plan, 'm1')?.loosePages).toEqual([1, 2, 3]);
    expect(plan.khatmaUpdates[0]?.remainingPages).toEqual([5, 6, 7]);
  });

  it('keeps loose pages consecutive even when the reader has completed an inside page', () => {
    const priorRound = assignment('a', [chunk(1, [1, 2])], { 1: 100 });
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', range(11, 31), 1, [priorRound])],
        members: [coveredMember('a', 5, range(15, 26))],
      }),
    );

    expect(chunkFor(plan, 'a')?.pages).toEqual(range(11, 15));
    expect(chunkFor(plan, 'a')?.round).toBe(2);
    expect(plan.khatmaUpdates[0]?.remainingPages).toEqual(range(16, 31));
  });

  it('uses different capacities to clear a fragmented front without member gaps', () => {
    const plan = planDistribution(
      input({
        khatmas: [
          khatma('k1', [...range(11, 14), ...range(27, 35)], 1, [
            assignment('a'),
            assignment('b'),
          ]),
        ],
        members: [member('a', 5), member('b', 4)],
      }),
    );

    expect(plan.chunks.map(({ memberId, pages }) => ({ memberId, pages }))).toEqual([
      { memberId: 'b', pages: range(11, 14) },
      { memberId: 'a', pages: range(27, 31) },
    ]);
    expect(plan.khatmaUpdates[0]?.remainingPages).toEqual(range(32, 35));
  });

  it('matches the next consecutive block to the reader with least prior overlap', () => {
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', range(11, 25), 0, [assignment('a'), assignment('b')])],
        members: [
          coveredMember('a', 5, range(11, 15)),
          coveredMember('b', 5, range(16, 20)),
        ],
      }),
    );

    expect(plan.chunks).toEqual([
      {
        khatmaId: 'k1',
        memberId: 'b',
        round: 1,
        pages: range(11, 15),
        loosePages: range(11, 15),
      },
      {
        khatmaId: 'k1',
        memberId: 'a',
        round: 1,
        pages: range(16, 20),
        loosePages: range(16, 20),
      },
    ]);
    expect(plan.khatmaUpdates[0]?.remainingPages).toEqual(range(21, 25));
  });

  it('keeps clean readers ahead of flagged readers before matching history', () => {
    const flagged = assignment('a', [chunk(1, [9, 10], true)], {}, 1);
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', range(1, 6), 1, [flagged, assignment('b')])],
        members: [coveredMember('a', 2, []), coveredMember('b', 2, [1, 2])],
      }),
    );

    expect(plan.chunks.map(({ memberId, pages }) => ({ memberId, pages }))).toEqual([
      { memberId: 'b', pages: [1, 2, 3, 4] },
      { memberId: 'a', pages: [5, 6] },
    ]);
  });

  it('uses rotated roster order when history overlap is tied', () => {
    const plan = planDistribution(
      input({
        khatmas: [khatma('k2', range(1, 8), 0, [assignment('a'), assignment('b')], 2)],
        members: [coveredMember('a', 3, []), coveredMember('b', 1, [])],
        newKhatmaSeriesNumber: 3,
      }),
    );

    expect(plan.chunks).toEqual([
      {
        khatmaId: 'k2',
        memberId: 'b',
        round: 1,
        pages: [1, 2, 3],
        loosePages: [1, 2, 3],
      },
      {
        khatmaId: 'k2',
        memberId: 'a',
        round: 1,
        pages: [4, 5, 6],
        loosePages: [4, 5, 6],
      },
    ]);
  });
});

describe('planDistribution — new pages for each reader (new round)', () => {
  const graded = (
    id: string,
    grade: number,
    pages: number,
    completedPages: number[] = [],
  ): DistributionMember => ({
    ...coveredMember(id, pages, completedPages),
    reliabilityScore: grade,
  });
  const newRound = (overrides: Partial<DistributionInput>) =>
    planDistribution(input({ prioritizeReliability: true, ...overrides }));
  const repeats = (
    plan: ReturnType<typeof planDistribution>,
    members: DistributionMember[],
  ) =>
    plan.chunks.reduce((sum, planned) => {
      const known = new Set(
        members.find((m) => m.id === planned.memberId)!.completedPages,
      );
      return sum + planned.pages.filter((page) => known.has(page)).length;
    }, 0);

  it('keeps the grade order when nobody would read a page twice', () => {
    const members = [graded('low', 3, 5), graded('high', 9, 5), graded('mid', 6, 5)];
    const plan = newRound({ khatmas: [khatma('k1', range(11, 60), 3, [])], members });
    expect(plan.chunks.map((c) => [c.memberId, c.pages[0]])).toEqual([
      ['high', 11],
      ['mid', 16],
      ['low', 21],
    ]);
  });

  it('swaps two readers of one khatma so each gets pages new to them', () => {
    // By grade alone `high` would get 11–15 again and `low` 16–20 again.
    const members = [
      graded('high', 9, 5, range(11, 15)),
      graded('low', 3, 5, range(16, 20)),
    ];
    const plan = newRound({ khatmas: [khatma('k1', range(11, 60), 3, [])], members });
    expect(chunkFor(plan, 'low')?.pages).toEqual(range(11, 15));
    expect(chunkFor(plan, 'high')?.pages).toEqual(range(16, 20));
    expect(repeats(plan, members)).toBe(0);
    // Nothing else about the round changes.
    expect(plan.khatmaUpdates).toEqual([
      { khatmaId: 'k1', remainingPages: range(21, 60), roundCount: 4 },
    ]);
  });

  it('finds an order with no repeats among readers of different loads', () => {
    // Slices of 5, 2 and 3 pages off the front of 3..12. Only one order
    // gives every reader unread pages: c takes 3–5, a 6–10, b 11–12.
    const members = [
      graded('a', 9, 5, [3, 4, 5, 11, 12]),
      graded('b', 8, 2, range(3, 10)),
      graded('c', 7, 3, range(6, 12)),
    ];
    const plan = newRound({ khatmas: [khatma('k1', range(3, 40), 1, [])], members });
    expect(chunkFor(plan, 'c')?.pages).toEqual([3, 4, 5]);
    expect(chunkFor(plan, 'a')?.pages).toEqual(range(6, 10));
    expect(chunkFor(plan, 'b')?.pages).toEqual([11, 12]);
    expect(repeats(plan, members)).toBe(0);
  });

  it('lets the grade, not the pages, decide who finishes the older khatma', () => {
    // Only one reader fits in k1. `high` has read its pages and `low` has
    // not, yet the older khatma still goes to the higher grade.
    const members = [graded('low', 3, 5), graded('high', 9, 5, range(600, 604))];
    const plan = newRound({
      khatmas: [
        khatma('k1', range(600, 604), 40, [], 1),
        khatma('k2', range(1, 604), 2, [], 2),
      ],
      members,
    });
    expect(chunkFor(plan, 'high')).toMatchObject({
      khatmaId: 'k1',
      pages: range(600, 604),
    });
    expect(chunkFor(plan, 'low')).toMatchObject({ khatmaId: 'k2' });
  });

  it('leaves the short last chunk of a drained khatma with the lowest grade', () => {
    // 12 pages for three readers of 5: the third gets the 2 that are left.
    // Serving `low` earlier would spare them a repeat, but would give them a
    // full chunk and leave the short one to a higher grade: nobody's load
    // may change. The two full chunks still swap.
    const members = [
      graded('high', 9, 5, range(11, 15)),
      graded('mid', 6, 5, range(16, 20)),
      graded('low', 3, 5, range(21, 22)),
    ];
    const plan = newRound({
      khatmas: [khatma('k1', range(11, 22), 3, [])],
      members,
      newKhatmaPool: [],
    });
    expect(chunkFor(plan, 'low')?.pages).toEqual([21, 22]);
    expect(chunkFor(plan, 'mid')?.pages).toEqual(range(11, 15));
    expect(chunkFor(plan, 'high')?.pages).toEqual(range(16, 20));
  });

  it('counts the two short opening pages as free for whoever gets them', () => {
    // Pages 1 and 2 do not count toward a load, so the reader who opens the
    // khatma may change: `high` has read its opening, `low` has not.
    const members = [graded('high', 9, 3, range(1, 5)), graded('low', 3, 3, range(6, 8))];
    const plan = newRound({ khatmas: [khatma('k1', range(1, 604), 0, [])], members });
    expect(chunkFor(plan, 'low')?.pages).toEqual(range(1, 5));
    expect(chunkFor(plan, 'high')?.pages).toEqual(range(6, 8));
  });

  it('treats a finished personal khatma as a fresh start', () => {
    // `done` holds all 604 pages: none of them is "already read" any more, so
    // the grade order stands and `done` is not pushed off the front.
    const members = [graded('done', 9, 5, range(1, 604)), graded('fresh', 3, 5)];
    const plan = newRound({ khatmas: [khatma('k1', range(11, 60), 3, [])], members });
    expect(chunkFor(plan, 'done')?.pages).toEqual(range(11, 15));
    expect(chunkFor(plan, 'fresh')?.pages).toEqual(range(16, 20));
  });

  it('does not hand a holding reader pages they still hold from another khatma', () => {
    const holder: DistributionMember = { ...graded('holder', 9, 3), holdPages: true };
    const other = graded('other', 3, 3);
    const plan = newRound({
      khatmas: [
        khatma('k1', range(11, 40), 3, [], 1),
        // Unread pages 11–13 from the series' newer khatma.
        khatma(
          'k2',
          range(50, 60),
          1,
          [assignment('holder', [chunk(1, [11, 12, 13])])],
          2,
        ),
      ],
      members: [holder, other],
    });
    expect(chunkFor(plan, 'other')?.pages).toEqual([11, 12, 13]);
    expect(chunkFor(plan, 'holder')?.pages).toEqual([14, 15, 16]);
  });

  it('keeps a whole surah with the reader it was chosen for', () => {
    // Surah 3 is pages 5–7. Served first, `unit` takes 5–6 off the front and
    // the rest of the surah; they have read 5–6 already. Serving `plain`
    // first would repeat nothing, but `plain` would take 5–6 as loose pages
    // and leave `unit` a broken surah and a lighter load, so it is ruled out.
    const members: DistributionMember[] = [
      { ...memberCap('unit', cap(2, 3)), reliabilityScore: 9, completedPages: [5, 6] },
      { ...memberCap('plain', cap(2)), reliabilityScore: 3, completedPages: [8, 9] },
    ];
    const plan = newRound({
      khatmas: [khatma('k1', range(5, 30), 1, [])],
      members,
      unitOfPage: units,
    });
    expect(chunkFor(plan, 'unit')?.pages).toEqual([5, 6, 7]);
    expect(chunkFor(plan, 'plain')?.pages).toEqual([8, 9]);
  });

  it('gives the same plan for the same state, and repeats far less than the grade order', () => {
    // Twelve readers of 5 or 2 pages who have each read exactly the slice the
    // grade order hands them: by grade alone every page would be a repeat.
    const fresh = Array.from({ length: 12 }, (_, index) =>
      graded(`m${index}`, 10 - index * 0.5, index % 3 === 0 ? 5 : 2),
    );
    const pool = range(21, 604);
    const byGrade = newRound({ khatmas: [khatma('k1', pool, 1, [])], members: fresh });
    const members = fresh.map((m) => ({
      ...m,
      completedPages: chunkFor(byGrade, m.id)!.pages,
    }));
    expect(repeats(byGrade, members)).toBe(36);

    const state = { khatmas: [khatma('k1', pool, 1, [])], members };
    const plan = newRound(state);
    expect(newRound(state)).toEqual(plan);
    expect(repeats(plan, members)).toBe(0);
    // The same pages leave the pool, and every reader keeps their load.
    expect(plan.khatmaUpdates).toEqual(byGrade.khatmaUpdates);
    for (const m of members) {
      expect(chunkFor(plan, m.id)?.pages).toHaveLength(
        chunkFor(byGrade, m.id)!.pages.length,
      );
    }
  });

  it('only reorders a new round: an adjustment still matches block by block', () => {
    const members = [
      graded('high', 9, 5, range(11, 15)),
      graded('low', 3, 5, range(16, 20)),
    ];
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', range(11, 60), 3, [])],
        members,
        mode: 'redistribution',
      }),
    );
    expect(chunkFor(plan, 'low')?.pages).toEqual(range(11, 15));
    expect(chunkFor(plan, 'high')?.pages).toEqual(range(16, 20));
  });
});

describe('planDistribution — settling (no auto-reclaim)', () => {
  it('skips an unread member and escalates their warning, keeping their pages', () => {
    const pending = assignment('m1', [chunk(1, [1, 2])]);
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', range(3, 10), 1, [pending])],
        members: [member('m1', 2)],
        newKhatmaPool: [],
      }),
    );
    expect(chunkFor(plan, 'm1')).toBeUndefined(); // nothing piled on
    expect(plan.streaks).toEqual({ m1: 1 }); // rounds-waited flag
    expect(plan.khatmaUpdates[0]).toEqual({
      khatmaId: 'k1',
      remainingPages: range(3, 10),
      roundCount: 1,
    });
  });

  it('keeps warning a holding member while assigning another daily chunk', () => {
    const pending = assignment('m1', [chunk(1, [3, 4])]);
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', range(5, 10), 1, [pending])],
        members: [{ ...member('m1', 2), holdPages: true }],
        newKhatmaPool: [],
      }),
    );

    expect(plan.streaks).toEqual({ m1: 1 });
    expect(chunkFor(plan, 'm1')).toEqual({
      khatmaId: 'k1',
      memberId: 'm1',
      round: 2,
      pages: [5, 6],
      loosePages: [5, 6],
    });
  });

  it('resets a finished member and serves their next chunk', () => {
    const done = assignment('m1', [chunk(1, [1, 2])], { 1: 111 }, 2);
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', [10, 11, 12], 1, [done])],
        members: [member('m1', 2)],
        newKhatmaPool: [],
      }),
    );
    expect(plan.streaks).toEqual({ m1: 0 });
    expect(chunkFor(plan, 'm1')).toEqual({
      khatmaId: 'k1',
      memberId: 'm1',
      round: 2,
      pages: [10, 11],
      loosePages: [10, 11],
    });
    expect(plan.khatmaUpdates[0]?.remainingPages).toEqual([12]);
  });

  it('does not penalize or reclaim from a disabled member holding a chunk', () => {
    const plan = planDistribution(
      input({
        khatmas: [
          khatma('k1', [5, 6], 1, [
            assignment('a', [chunk(1, [1, 2])]), // pending but paused
            assignment('b', [chunk(1, [3, 4])], { 1: 1000 }),
          ]),
        ],
        members: [member('a', 2, false), member('b', 2)],
      }),
    );
    expect(plan.streaks).toEqual({}); // disabled streak frozen, done b already 0
    expect(chunkFor(plan, 'a')).toBeUndefined(); // skipped, keeps [1,2]
    expect(chunkFor(plan, 'b')?.pages).toEqual([5, 6]); // b draws the pool (a's pages NOT returned)
    expect(plan.khatmaUpdates).toEqual([
      { khatmaId: 'k1', remainingPages: [], roundCount: 2 },
    ]);
  });
});

describe('planDistribution — rollover', () => {
  it('mints khatma N+1 when the pool drains and never spans a chunk across khatmas', () => {
    const plan = planDistribution(
      input({
        khatmas: [
          khatma('k1', [601, 602, 603], 5, [
            assignment('a'),
            assignment('b'),
            assignment('c'),
          ]),
        ],
        members: [member('a', 2), member('b', 2), member('c', 2)],
        newKhatmaPool: [1, 2, 3, 4, 5],
      }),
    );
    expect(chunkFor(plan, 'a')?.pages).toEqual([601, 602]);
    expect(chunkFor(plan, 'b')).toEqual({
      khatmaId: 'k1',
      memberId: 'b',
      round: 6,
      pages: [603],
      loosePages: [603],
    });
    expect(chunkFor(plan, 'c')).toEqual({
      khatmaId: null,
      memberId: 'c',
      round: 1,
      pages: [1, 2, 3, 4],
      loosePages: [1, 2, 3, 4],
    });
    expect(plan.rollover).toEqual({ remainingPages: [5] });
    expect(plan.khatmaUpdates).toEqual([
      { khatmaId: 'k1', remainingPages: [], roundCount: 6 },
    ]);
  });

  it('drains the oldest khatma first while two coexist', () => {
    // k1 got pages back via an earlier (manual) release; k2 is the newer khatma.
    const plan = planDistribution(
      input({
        khatmas: [
          khatma('k1', [7, 8], 6, [assignment('a', [chunk(5, [1, 2], true)], {}, 1)]),
          khatma('k2', [10, 11, 12, 13], 1, [
            assignment('b', [chunk(1, [9, 9])], { 1: 1 }),
          ]),
        ],
        members: [member('a', 2), member('b', 2)],
      }),
    );
    // b is clean → served first, from the OLDEST pool (k1); a is flagged → after.
    expect(chunkFor(plan, 'b')).toEqual({
      khatmaId: 'k1',
      memberId: 'b',
      round: 7,
      pages: [7, 8],
      loosePages: [7, 8],
    });
    expect(chunkFor(plan, 'a')).toEqual({
      khatmaId: 'k2',
      memberId: 'a',
      round: 2,
      pages: [10, 11],
      loosePages: [10, 11],
    });
  });
});

describe('planDistribution — completion', () => {
  it('completes a sealed khatma once every chunk is done or released', () => {
    const plan = planDistribution(
      input({
        khatmas: [
          khatma('k1', [], 9, [
            assignment('a', [chunk(9, [603, 604])], { 9: 1000 }),
            assignment('b', [chunk(8, [1, 2], true)], {}, 1),
          ]),
          khatma('k2', [50, 51, 52, 53], 1, [assignment('a'), assignment('b')]),
        ],
        members: [member('a', 2), member('b', 2)],
      }),
    );
    expect(plan.completions).toEqual(['k1']);
    expect(plan.khatmaUpdates).toEqual([
      { khatmaId: 'k1', remainingPages: [], roundCount: 9 },
      { khatmaId: 'k2', remainingPages: [], roundCount: 2 },
    ]);
    expect(chunkFor(plan, 'a')?.khatmaId).toBe('k2');
  });

  it('does not complete a khatma whose last chunk is pending', () => {
    const plan = planDistribution(
      input({
        khatmas: [khatma('k1', [601, 602], 9, [assignment('b')])],
        members: [member('b', 2)],
        newKhatmaPool: [],
      }),
    );
    expect(chunkFor(plan, 'b')?.pages).toEqual([601, 602]);
    expect(plan.khatmaUpdates).toEqual([
      { khatmaId: 'k1', remainingPages: [], roundCount: 10 },
    ]);
    expect(plan.completions).toEqual([]);
  });
});

describe('releaseChunk', () => {
  it('returns a pending chunk to the pool and clears the streak', () => {
    const a = assignment('m1', [chunk(2, [50, 51])], {}, 2);
    expect(releaseChunk(a, [1, 2, 3])).toEqual({
      rounds: [2],
      remainingPages: [1, 2, 3, 50, 51],
      missedStreak: 0,
    });
  });

  it('returns every accumulated pending round to the pool together', () => {
    const a = assignment('m1', [chunk(1, [50, 51]), chunk(2, [52, 53])], {}, 2);
    expect(releaseChunk(a, [1, 2, 3])).toEqual({
      rounds: [1, 2],
      remainingPages: [1, 2, 3, 50, 51, 52, 53],
      missedStreak: 0,
    });
  });

  it('has nothing to release once the chunk is done', () => {
    const a = assignment('m1', [chunk(2, [50, 51])], { 2: 1 });
    expect(releaseChunk(a, [1, 2, 3])).toBeUndefined();
  });
});

describe('recallLoosePagesFromAssignment', () => {
  it('recalls loose pages but preserves the whole-surah portion', () => {
    const a = assignment('m1', [{ ...chunk(1, [1, 2, 3, 4]), loosePages: [1] }]);
    const result = recallLoosePagesFromAssignment(a, [5, 6]);
    expect(result?.remainingPages).toEqual([1, 5, 6]);
    expect(result?.assignment.rounds[0]).toEqual({
      round: 1,
      date: '2026-07-01',
      pages: [2, 3, 4],
      loosePages: [],
      redistributedPages: [1],
    });
  });

  it('recalls loose pages from every accumulated pending round', () => {
    const a = assignment('m1', [chunk(1, [5, 6]), chunk(2, [7, 8])], {}, 2);
    const result = recallLoosePagesFromAssignment(a, [9]);

    expect(result?.remainingPages).toEqual([5, 6, 7, 8, 9]);
    expect(result?.assignment.rounds).toEqual([
      expect.objectContaining({ round: 1, pages: [], released: true }),
      expect.objectContaining({ round: 2, pages: [], released: true }),
    ]);
    expect(result?.assignment.missedStreak).toBe(0);
  });

  it('recalls all pages when the chunk marks all of them as loose', () => {
    const result = recallLoosePagesFromAssignment(
      assignment('m1', [chunk(1, [1, 2])], {}, 2),
      [3, 4],
    );
    expect(result?.remainingPages).toEqual([1, 2, 3, 4]);
    expect(result?.assignment.missedStreak).toBe(0);
    expect(result?.assignment.rounds[0]?.released).toBe(true);
  });

  it('preserves a whole-unit chunk with no loose pages', () => {
    expect(
      recallLoosePagesFromAssignment(
        assignment('m1', [{ ...chunk(1, [1, 2, 3, 4]), loosePages: [] }]),
        [5],
      ),
    ).toBeUndefined();
  });
});

describe('recallLoosePagesForRedistribution', () => {
  it('makes only unread loose-page readers eligible for replacement pages', () => {
    const unread = assignment('unread', [chunk(1, [1, 2])]);
    const finished = assignment('finished', [chunk(1, [3, 4])], { 1: 100 });
    const noCurrentPages = assignment('new-member');

    const result = recallLoosePagesForRedistribution([
      khatma('k1', [5, 6], 1, [unread, finished, noCurrentPages]),
    ]);

    expect(result.eligibleMemberIds).toEqual(new Set(['unread']));
    expect(result.changedAssignments).toEqual(new Set(['k1:unread']));
    expect(result.khatmas[0]?.remainingPages).toEqual([1, 2, 5, 6]);
    expect(result.khatmas[0]?.assignments.find((a) => a.memberId === 'finished')).toBe(
      finished,
    );
  });

  it('keeps a reader ineligible when a preserved whole-unit portion remains', () => {
    const mixed = assignment('mixed', [{ ...chunk(1, [1, 2, 3]), loosePages: [1] }]);

    const result = recallLoosePagesForRedistribution([khatma('k1', [4], 1, [mixed])]);

    expect(result.eligibleMemberIds).toEqual(new Set());
    expect(result.khatmas[0]?.remainingPages).toEqual([1, 4]);
    expect(result.khatmas[0]?.assignments[0]?.rounds[0]?.pages).toEqual([2, 3]);
  });
});
