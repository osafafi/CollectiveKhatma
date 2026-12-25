import { describe, expect, it } from 'vitest';
import {
  completedReadingLog,
  currentChunk,
  donePageCount,
  hasPendingChunk,
  isRoundDone,
  khatmaProgress,
  khatmaShieldProgress,
  latestChunkForRound,
  memberReadingInsights,
  memberReliabilityScores,
  pendingReaders,
  roundReaderRecords,
} from '@/domain/progress';
import type { Assignment, Khatma, Person, RoundChunk } from '@/domain/types';

function chunk(
  round: number,
  date: string,
  pages: number[],
  released?: true,
): RoundChunk {
  return {
    round,
    date,
    pages,
    loosePages: [...pages],
    redistributedPages: [],
    ...(released ? { released } : {}),
  };
}

// Round 1 done, round 2 (pages 5-6) still pending.
const partly: Assignment = {
  memberId: 'a',
  rounds: [chunk(1, '2026-07-08', [1, 2]), chunk(2, '2026-07-09', [5, 6])],
  doneByRound: { 1: 1_000 },
  missedStreak: 0,
};

// Fully done.
const finished: Assignment = {
  memberId: 'b',
  rounds: [chunk(1, '2026-07-08', [10, 11])],
  doneByRound: { 1: 3_000 },
  missedStreak: 0,
};

// Missed their round: the chunk was released, so nothing is pending.
const flagged: Assignment = {
  memberId: 'c',
  rounds: [chunk(1, '2026-07-08', [20, 21], true)],
  doneByRound: {},
  missedStreak: 1,
};

// Just joined — no rounds yet (the fresh-khatma shape).
const fresh: Assignment = {
  memberId: 'd',
  rounds: [],
  doneByRound: {},
  missedStreak: 0,
};

describe('per-assignment progress', () => {
  it('reads round-done marks', () => {
    expect(isRoundDone(partly, 1)).toBe(true);
    expect(isRoundDone(partly, 2)).toBe(false);
    expect(isRoundDone(fresh, 1)).toBe(false);
  });

  it('finds the pending chunk (and none when done, released, or empty)', () => {
    expect(currentChunk(partly)?.round).toBe(2);
    expect(currentChunk(finished)).toBeUndefined();
    expect(currentChunk(flagged)).toBeUndefined(); // released is never pending
    expect(currentChunk(fresh)).toBeUndefined();
    expect(hasPendingChunk(partly)).toBe(true);
    expect(hasPendingChunk(flagged)).toBe(false);
  });

  it('combines accumulated pending rounds into one readable page set', () => {
    const holding: Assignment = {
      memberId: 'holding',
      rounds: [chunk(1, '2026-07-08', [3, 4]), chunk(2, '2026-07-09', [5, 6])],
      doneByRound: {},
      missedStreak: 1,
    };

    expect(currentChunk(holding)).toMatchObject({
      round: 2,
      pages: [3, 4, 5, 6],
      loosePages: [3, 4, 5, 6],
    });
  });

  it('counts completed pages, never crediting released chunks', () => {
    expect(donePageCount(partly)).toBe(2); // round 1 only
    expect(donePageCount(finished)).toBe(2);
    expect(donePageCount(flagged)).toBe(0);
    expect(donePageCount(fresh)).toBe(0);
  });

  it('reads explicit chunk lifecycle statuses without legacy fields', () => {
    const explicit: Assignment = {
      memberId: 'status-reader',
      rounds: [
        { ...chunk(1, '2026-07-20', [1, 2]), status: 'completed', completedAt: 1 },
        { ...chunk(2, '2026-07-21', [3, 4]), status: 'released', releasedAt: 2 },
        { ...chunk(3, '2026-07-22', [5, 6]), status: 'pending' },
      ],
      doneByRound: {},
      missedStreak: 0,
    };

    expect(isRoundDone(explicit, 1)).toBe(true);
    expect(donePageCount(explicit)).toBe(2);
    expect(currentChunk(explicit)?.pages).toEqual([5, 6]);
  });

  it('finds the replacement chunk appended by a same-round redistribution', () => {
    const redistributed: Assignment = {
      ...partly,
      rounds: [
        { ...chunk(2, '2026-07-09', [], true), redistributedPages: [5, 6] },
        chunk(2, '2026-07-09', [7, 8]),
      ],
    };

    expect(latestChunkForRound(redistributed, 2)?.pages).toEqual([7, 8]);
    expect(latestChunkForRound(redistributed, 3)).toBeUndefined();
  });
});

describe('khatmaProgress', () => {
  it('aggregates group completion against the khatma total', () => {
    const progress = khatmaProgress({ totalPages: 10, remainingPages: [7, 8] }, [
      partly,
      finished,
    ]);
    expect(progress.donePages).toBe(4);
    expect(progress.totalPages).toBe(10);
    expect(progress.percent).toBe(40);
    expect(progress.complete).toBe(false);
  });

  it('is complete only when the pool is drained AND nothing is pending', () => {
    expect(
      khatmaProgress({ totalPages: 2, remainingPages: [] }, [finished]).complete,
    ).toBe(true);
    // Pool drained but a chunk is still being read.
    expect(khatmaProgress({ totalPages: 4, remainingPages: [] }, [partly]).complete).toBe(
      false,
    );
    // Nothing pending but pages remain unassigned.
    expect(
      khatmaProgress({ totalPages: 4, remainingPages: [3] }, [finished]).complete,
    ).toBe(false);
  });

  it('is safe for a khatma with no assignments', () => {
    expect(khatmaProgress({ totalPages: 0, remainingPages: [] }, [])).toEqual({
      donePages: 0,
      totalPages: 0,
      percent: 0,
      complete: false,
    });
  });
});

describe('pending readers', () => {
  it('lists members with a pending chunk (admin §8 list)', () => {
    expect(pendingReaders([partly, finished, flagged, fresh])).toEqual(['a']);
  });
});

describe('round reader records', () => {
  it("classifies each member's latest readable chunk regardless of its round", () => {
    const currentDone: Assignment = {
      memberId: 'e',
      rounds: [chunk(3, '2026-07-10', [30, 31])],
      doneByRound: { 3: 4_000 },
      missedStreak: 0,
    };
    expect(roundReaderRecords([partly, finished, flagged, fresh, currentDone])).toEqual({
      completed: [
        { memberId: 'e', round: 3, pages: [30, 31] },
        { memberId: 'b', round: 1, pages: [10, 11] },
      ],
      pending: [{ memberId: 'a', round: 2, pages: [5, 6] }],
    });
  });
});

describe('completed reading log', () => {
  it('lists only truly completed chunks, newest completion first', () => {
    // Explicit-status chunks: a recalled (released) one, its same-round
    // replacement read later, and a pool-drained empty chunk.
    const recalled: Assignment = {
      memberId: 'e',
      rounds: [
        { ...chunk(2, '2026-07-09', [40, 41]), status: 'released', releasedAt: 4_500 },
        { ...chunk(2, '2026-07-09', [40]), status: 'completed', completedAt: 5_000 },
        { ...chunk(3, '2026-07-10', []), status: 'completed', completedAt: 6_000 },
      ],
      doneByRound: { 2: 5_000, 3: 6_000 },
      missedStreak: 0,
    };
    expect(completedReadingLog([partly, finished, flagged, fresh, recalled])).toEqual([
      { memberId: 'e', round: 2, pages: [40], completedAt: 5_000 },
      { memberId: 'b', round: 1, pages: [10, 11], completedAt: 3_000 },
      { memberId: 'a', round: 1, pages: [1, 2], completedAt: 1_000 },
    ]);
  });

  it('drops a round once the admin clears its done mark', () => {
    // clearRoundDone's shape: status back to pending, no completedAt or doneByRound.
    const cleared: Assignment = {
      memberId: 'a',
      rounds: [
        { ...chunk(1, '2026-07-08', [1, 2]), status: 'completed', completedAt: 1_000 },
        { ...chunk(2, '2026-07-09', [3, 4]), status: 'pending' },
      ],
      doneByRound: { 1: 1_000 },
      missedStreak: 0,
    };
    expect(completedReadingLog([cleared])).toEqual([
      { memberId: 'a', round: 1, pages: [1, 2], completedAt: 1_000 },
    ]);
  });

  it('keeps one line per round when held rounds finish together', () => {
    const held: Assignment = {
      memberId: 'a',
      rounds: [chunk(1, '2026-07-08', [1, 2]), chunk(2, '2026-07-09', [7, 8])],
      doneByRound: { 1: 2_000, 2: 2_000 },
      missedStreak: 0,
    };
    expect(completedReadingLog([held]).map((entry) => entry.round)).toEqual([2, 1]);
  });
});

describe('memberReadingInsights', () => {
  const atLocalNoon = (year: number, month: number, day: number): number =>
    new Date(year, month - 1, day, 12).getTime();

  const member = (id: string, completedPages: number[]): Person => ({
    id,
    name: id,
    completedPages,
    pagesPerDay: 2,
    enabled: true,
    createdAt: 1,
  });

  const khatma = (
    status: Khatma['status'],
    memberIds: string[],
  ): Pick<Khatma, 'status' | 'memberIds'> => ({ status, memberIds });

  it('derives rank, completed khatmas, monthly pages, and the round streak', () => {
    const history: Assignment[] = [
      {
        memberId: 'selected',
        rounds: [
          chunk(1, '2026-06-30', [1]),
          chunk(2, '2026-07-01', [2, 3]),
          chunk(3, '2026-07-01', [4]),
          chunk(4, '2026-07-02', [5, 6, 7]),
          chunk(5, '2026-07-04', [8]),
        ],
        doneByRound: {
          1: atLocalNoon(2026, 7, 1),
          2: atLocalNoon(2026, 7, 1),
          3: atLocalNoon(2026, 7, 1),
          4: atLocalNoon(2026, 7, 2),
          5: atLocalNoon(2026, 7, 4),
        },
        missedStreak: 0,
      },
    ];

    expect(
      memberReadingInsights({
        memberId: 'selected',
        roster: [
          member('leader', [1, 2, 3, 4, 5]),
          member('selected', [1, 2, 3]),
          member('tied', [7, 8, 9]),
          member('behind', []),
        ],
        khatmas: [
          khatma('completed', ['selected']),
          khatma('completed', ['selected', 'leader']),
          khatma('completed', ['leader']),
          khatma('active', ['selected']),
        ],
        assignments: history,
        referenceTime: atLocalNoon(2026, 7, 22),
      }),
    ).toEqual({
      lifetimePagesRead: 8,
      fullKhatmas: 0,
      nextKhatmaPages: 8,
      nextKhatmaPercent: 1,
      topReaderPercent: 50,
      completedKhatmas: 2,
      pagesReadThisMonth: 8,
      // 2026-07-03 had no round, so it does not break the streak.
      roundStreak: 5,
      roundStreakStartedOn: '2026-06-30',
      completedWirdDays: 0,
    });
  });

  it('ranks a reader in their second personal khatma ahead of one still in the first', () => {
    // `selected` finished the whole Quran once and has started again: 3 pages
    // of the new personal khatma outrank 600 pages of someone's first.
    const insights = memberReadingInsights({
      memberId: 'selected',
      roster: [
        { ...member('selected', [1, 2, 3]), coverageCycles: 1 },
        member(
          'first-time',
          Array.from({ length: 600 }, (_, index) => index + 1),
        ),
        { ...member('further', [1, 2, 3, 4]), coverageCycles: 1 },
      ],
      khatmas: [],
      assignments: [],
      referenceTime: atLocalNoon(2026, 7, 22),
    });
    expect(insights.topReaderPercent).toBe(67);
    // The roster proves at least one whole Quran plus three pages were read.
    expect(insights.lifetimePagesRead).toBe(607);
    expect(insights.fullKhatmas).toBe(1);
  });

  it('ignores other members, untimed released rounds, empty rounds, and invalid done marks', () => {
    const released = chunk(1, '2026-07-20', [1, 2], true);
    const empty = chunk(2, '2026-07-20', []);
    const invalid = chunk(3, '2026-07-20', [3]);

    expect(
      memberReadingInsights({
        memberId: 'selected',
        roster: [member('selected', [])],
        khatmas: [],
        assignments: [
          {
            memberId: 'selected',
            rounds: [released, empty, invalid],
            doneByRound: {
              1: atLocalNoon(2026, 7, 20),
              2: atLocalNoon(2026, 7, 20),
              3: Number.NaN,
            },
            missedStreak: 0,
          },
          {
            memberId: 'other',
            rounds: [chunk(1, '2026-07-20', [4, 5])],
            doneByRound: { 1: atLocalNoon(2026, 7, 20) },
            missedStreak: 0,
          },
        ],
        referenceTime: atLocalNoon(2026, 7, 22),
      }),
    ).toMatchObject({
      lifetimePagesRead: 0,
      topReaderPercent: 100,
      pagesReadThisMonth: 0,
      roundStreak: 0,
    });
  });

  const quran = Array.from({ length: 604 }, (_, index) => index + 1);
  const readRounds = (...rounds: number[][]): Assignment => ({
    memberId: 'selected',
    rounds: rounds.map((pages, index) => chunk(index + 1, '2026-07-20', pages)),
    doneByRound: Object.fromEntries(
      rounds.map((_, index) => [index + 1, atLocalNoon(2026, 7, 20)]),
    ),
    missedStreak: 0,
  });

  it('counts re-read pages toward full khatmas past the first', () => {
    expect(
      memberReadingInsights({
        memberId: 'selected',
        roster: [member('selected', quran)],
        khatmas: [],
        assignments: [
          readRounds(quran, quran.slice(0, 600)),
          readRounds(quran.slice(0, 10)),
        ],
      }),
    ).toMatchObject({
      lifetimePagesRead: 1_214,
      fullKhatmas: 2,
      nextKhatmaPages: 6,
      nextKhatmaPercent: 0,
    });
  });

  it('credits Wird pages on their saved calendar days but keeps them out of the round streak', () => {
    const result = memberReadingInsights({
      memberId: 'selected',
      roster: [member('selected', [])],
      khatmas: [],
      assignments: [],
      wirdCompletions: [
        {
          id: 'day-1',
          memberId: 'selected',
          date: '2026-06-30',
          completedAt: atLocalNoon(2026, 7, 1),
          contentKind: 'quran',
          pages: [1, 2, 3],
        },
        {
          id: 'day-2',
          memberId: 'selected',
          date: '2026-07-01',
          completedAt: atLocalNoon(2026, 7, 1),
          contentKind: 'quran',
          pages: [1, 2, 3],
        },
        {
          id: 'day-3',
          memberId: 'selected',
          date: '2026-07-02',
          completedAt: atLocalNoon(2026, 7, 2),
          contentKind: 'dua',
          pages: [],
        },
      ],
      referenceTime: atLocalNoon(2026, 7, 20),
    });

    expect(result).toMatchObject({
      lifetimePagesRead: 6,
      pagesReadThisMonth: 3,
      roundStreak: 0,
      completedWirdDays: 3,
    });
  });

  it('never reports 603 pages as a finished khatma', () => {
    expect(
      memberReadingInsights({
        memberId: 'selected',
        roster: [member('selected', [])],
        khatmas: [],
        assignments: [readRounds(quran.slice(0, 603))],
      }),
    ).toMatchObject({ fullKhatmas: 0, nextKhatmaPages: 603, nextKhatmaPercent: 99 });
  });

  it('keeps the unique lifetime set as a floor when history is out of view', () => {
    expect(
      memberReadingInsights({
        memberId: 'selected',
        roster: [member('selected', quran)],
        khatmas: [],
        assignments: [readRounds(quran.slice(0, 100))],
      }),
    ).toMatchObject({ lifetimePagesRead: 604, fullKhatmas: 1, nextKhatmaPages: 0 });
  });
});

describe('khatmaShieldProgress', () => {
  const khatmas = (count: number): number => Math.round(count * 604);

  it('starts with no shield and bronze one khatma away', () => {
    expect(khatmaShieldProgress(0)).toEqual({
      current: undefined,
      next: { tier: 'bronze', remainingKhatmas: 1 },
      steps: [0, 0],
    });
    expect(khatmaShieldProgress(-5)).toEqual(khatmaShieldProgress(0));
  });

  it('earns bronze at 1, silver at 5, and gold at 10 full khatmas', () => {
    expect(khatmaShieldProgress(khatmas(1) - 1).current).toBeUndefined();
    expect(khatmaShieldProgress(khatmas(1)).current).toBe('bronze');
    expect(khatmaShieldProgress(khatmas(4.99)).current).toBe('bronze');
    expect(khatmaShieldProgress(khatmas(5)).current).toBe('silver');
    expect(khatmaShieldProgress(khatmas(9.99)).current).toBe('silver');
    expect(khatmaShieldProgress(khatmas(10)).current).toBe('gold');
  });

  it('fills each step with partial khatmas and names the next shield', () => {
    expect(khatmaShieldProgress(khatmas(3.5))).toEqual({
      current: 'bronze',
      next: { tier: 'silver', remainingKhatmas: 2 },
      steps: [0.625, 0],
    });
    expect(khatmaShieldProgress(khatmas(6))).toEqual({
      current: 'silver',
      next: { tier: 'gold', remainingKhatmas: 4 },
      steps: [1, 0.2],
    });
  });

  it('keeps gold with a full path and no next shield beyond ten', () => {
    expect(khatmaShieldProgress(khatmas(23))).toEqual({
      current: 'gold',
      next: undefined,
      steps: [1, 1],
    });
  });
});

describe('memberReliabilityScores', () => {
  const atLocalNoon = (year: number, month: number, day: number): number =>
    new Date(year, month - 1, day, 12).getTime();

  it('weights the longest round streak at 70% and delivered pages/day at 30%', () => {
    const rounds = Array.from({ length: 3 }, (_, index) => ({
      ...chunk(index + 1, `2026-08-0${index + 1}`, [index * 5 + 1, index * 5 + 2]),
      completedAt: atLocalNoon(2026, 8, index === 0 ? 1 : 3),
      status: 'completed' as const,
    }));
    const assignments: Assignment[] = [
      { memberId: 'reader', rounds, doneByRound: {}, missedStreak: 0 },
      {
        memberId: 'reader',
        rounds: [
          {
            ...chunk(1, '2026-08-02', [20, 21, 22, 23]),
            completedAt: atLocalNoon(2026, 8, 3),
            status: 'completed',
          },
        ],
        doneByRound: {},
        missedStreak: 0,
      },
      {
        memberId: 'ignored',
        rounds: [
          {
            ...chunk(1, '2026-08-01', [30, 31]),
            status: 'released',
          },
        ],
        doneByRound: {},
        missedStreak: 0,
      },
    ];

    expect(
      memberReliabilityScores([{ id: 'reader' }, { id: 'new' }], assignments),
    ).toEqual({
      reader: {
        grade: 1.9,
        longestRoundStreak: 4,
        averageCompletedPagesPerReadingDay: 3.3,
      },
      new: {
        grade: 0,
        longestRoundStreak: 0,
        averageCompletedPagesPerReadingDay: 0,
      },
    });
  });
});
