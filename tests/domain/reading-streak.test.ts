import { describe, expect, it } from 'vitest';
import {
  distributionHistoryGrade,
  memberDistributionGrade,
  parseDistributionHistory,
  reliabilityGrade,
  replaceKhatmaHistory,
  roundLedger,
  roundStreak,
  serializeDistributionHistory,
  utcCalendarDay,
} from '@/domain/readingStreak';
import type { Assignment, RoundChunk } from '@/domain/types';

const DAY_MS = 86_400_000;
const day = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;
/** Midday UTC of a date, so local and UTC calendars agree in any test timezone. */
const at = (iso: string): number => Date.parse(`${iso}T12:00:00Z`);

function done(
  round: number,
  date: string,
  finishedOn: string,
  pages = [1, 2],
): RoundChunk {
  return {
    round,
    date,
    pages,
    loosePages: [...pages],
    redistributedPages: [],
    status: 'completed',
    completedAt: at(finishedOn),
  };
}

function pending(round: number, date: string, pages = [1, 2]): RoundChunk {
  return {
    round,
    date,
    pages,
    loosePages: [...pages],
    redistributedPages: [],
    status: 'pending',
  };
}

function released(
  round: number,
  date: string,
  releasedOn: string | undefined,
  pages = [1, 2],
): RoundChunk {
  return {
    round,
    date,
    pages,
    loosePages: [...pages],
    redistributedPages: [],
    status: 'released',
    released: true,
    ...(releasedOn ? { releasedAt: at(releasedOn) } : {}),
    releaseReason: 'admin-release',
  };
}

const assignment = (rounds: RoundChunk[], memberId = 'reader'): Assignment => ({
  memberId,
  rounds,
  doneByRound: {},
  missedStreak: 0,
});

const streakOf = (assignments: Assignment[], today?: string) =>
  roundStreak(
    roundLedger('reader', assignments, {
      calendarDay: utcCalendarDay,
      ...(today ? { today: day(today) } : {}),
    }),
  );

describe('round streak', () => {
  it('never breaks on a day without a round, or when two rounds share a date', () => {
    // The 2026-11-25 round was distributed after midnight and stamped 11-26,
    // so no round carries 11-25 and the evening round shares 11-26.
    const history = assignment([
      done(1, '2026-11-23', '2026-11-24'),
      done(2, '2026-11-24', '2026-11-24'),
      done(3, '2026-11-26', '2026-11-26'),
      done(4, '2026-11-26', '2026-11-27'),
      done(5, '2026-11-30', '2026-11-30'),
    ]);

    expect(streakOf([history], '2026-12-01')).toEqual({
      current: 5,
      longest: 5,
      startedOn: '2026-11-23',
    });
  });

  it('lets a reader hold pages up to three days and breaks on the fourth', () => {
    const onTime = assignment([
      done(1, '2026-12-01', '2026-12-04'),
      done(2, '2026-12-02', '2026-12-04'),
    ]);
    expect(streakOf([onTime]).current).toBe(2);

    const tooLate = assignment([
      done(1, '2026-11-28', '2026-11-29'),
      done(2, '2026-12-01', '2026-12-05'),
      done(3, '2026-12-02', '2026-12-05'),
      done(4, '2026-12-03', '2026-12-05'),
    ]);
    expect(streakOf([tooLate])).toEqual({
      current: 2,
      longest: 2,
      startedOn: '2026-12-02',
      brokenOn: '2026-12-01',
    });
  });

  it('breaks once unread pages pass the grace, judged only against a supplied today', () => {
    const history = assignment([
      done(1, '2026-12-01', '2026-12-01'),
      pending(2, '2026-12-02'),
    ]);

    expect(streakOf([history], '2026-12-05')).toMatchObject({
      current: 1,
      startedOn: '2026-12-01',
    });
    expect(streakOf([history], '2026-12-06')).toEqual({
      current: 0,
      longest: 1,
      brokenOn: '2026-12-02',
    });
    expect(streakOf([history]).current).toBe(1);
  });

  it('breaks on pages taken back only after the member held them past the grace', () => {
    const takenBack = (releasedOn: string | undefined) =>
      assignment([
        done(1, '2026-12-01', '2026-12-01'),
        released(2, '2026-12-02', releasedOn),
        done(3, '2026-12-03', '2026-12-03'),
      ]);

    // Taken back the next day, or on the 3rd day: neutral, the streak holds.
    for (const releasedOn of ['2026-12-03', '2026-12-05', undefined]) {
      expect(streakOf([takenBack(releasedOn)])).toEqual({
        current: 2,
        longest: 2,
        startedOn: '2026-12-01',
      });
    }
    // Taken back on the 4th day: held too long, like a late finish.
    expect(streakOf([takenBack('2026-12-06')])).toEqual({
      current: 1,
      longest: 1,
      startedOn: '2026-12-03',
      brokenOn: '2026-12-02',
    });
  });

  it('treats empty and fully recalled rounds as neutral', () => {
    const history = assignment([
      done(1, '2026-12-01', '2026-12-01'),
      { ...released(2, '2026-12-02', '2026-12-09', []), releaseReason: 'redistributed' },
      { ...done(3, '2026-12-03', '2026-12-03'), pages: [] },
      done(4, '2026-12-04', '2026-12-04'),
    ]);

    expect(streakOf([history]).current).toBe(2);
  });

  it('lets a break outweigh other rounds of its date and merges khatmas by date', () => {
    const khatmaN = assignment([
      done(1, '2026-12-01', '2026-12-01'),
      released(2, '2026-12-02', '2026-12-07'),
    ]);
    const khatmaNext = assignment([
      done(1, '2026-12-02', '2026-12-02'),
      done(2, '2026-12-03', '2026-12-03'),
    ]);

    expect(streakOf([khatmaN, khatmaNext])).toEqual({
      current: 1,
      longest: 1,
      startedOn: '2026-12-03',
      brokenOn: '2026-12-02',
    });
  });

  it('reads legacy done marks and leaves unreadable ones out', () => {
    const legacy: Assignment = {
      memberId: 'reader',
      rounds: [
        {
          round: 1,
          date: '2026-12-01',
          pages: [1],
          loosePages: [1],
          redistributedPages: [],
        },
        {
          round: 2,
          date: '2026-12-02',
          pages: [2],
          loosePages: [2],
          redistributedPages: [],
        },
        { ...pending(3, '2026-11-01'), round: 1 },
      ],
      doneByRound: { 1: at('2026-12-01'), 2: Number.NaN },
      missedStreak: 0,
    };

    expect(streakOf([legacy], '2026-12-10')).toEqual({
      current: 1,
      longest: 1,
      startedOn: '2026-12-01',
    });
  });

  it('ignores other members', () => {
    expect(
      streakOf([assignment([done(1, '2026-12-01', '2026-12-01')], 'someone-else')]),
    ).toEqual({ current: 0, longest: 0 });
  });
});

describe('reliabilityGrade', () => {
  it('gives full streak credit at 30 rounds and full page credit at 10 pages', () => {
    expect(reliabilityGrade(30, 10)).toBe(10);
    expect(reliabilityGrade(90, 3)).toBe(7.9);
    expect(reliabilityGrade(15, 0)).toBe(3.5);
  });
});

describe('stored planner history', () => {
  const khatmaA = assignment([
    done(1, '2026-12-01', '2026-12-01', [1, 2, 3]),
    released(2, '2026-12-02', '2026-12-08'),
    released(4, '2026-12-03', '2026-12-04', [7]),
    done(3, '2026-12-03', '2026-12-04'),
  ]);
  const khatmaB = assignment([
    done(1, '2026-12-04', '2026-12-09', [5]),
    done(2, '2026-12-05', '2026-12-05'),
  ]);

  it('grades merged per-khatma entries exactly like the full history', () => {
    let entries = replaceKhatmaHistory({}, 'A', 'reader', khatmaA);
    entries = replaceKhatmaHistory(entries, 'B', 'reader', khatmaB);

    expect(entries).toEqual({
      [`A|k|${day('2026-12-01')}`]: 1,
      [`A|p|${day('2026-12-01')}`]: 3,
      [`A|b|${day('2026-12-02')}`]: 1,
      [`A|k|${day('2026-12-03')}`]: 1,
      [`A|p|${day('2026-12-03')}`]: 2,
      [`B|b|${day('2026-12-04')}`]: 1,
      [`B|p|${day('2026-12-04')}`]: 1,
      [`B|k|${day('2026-12-05')}`]: 1,
      [`B|p|${day('2026-12-05')}`]: 2,
    });
    expect(distributionHistoryGrade(entries)).toBe(
      memberDistributionGrade('reader', [khatmaA, khatmaB]),
    );
  });

  it("replaces only the written khatma's entries and drops them on removal", () => {
    const entries = replaceKhatmaHistory(
      replaceKhatmaHistory({}, 'A', 'reader', khatmaA),
      'B',
      'reader',
      khatmaB,
    );
    const withoutA = replaceKhatmaHistory(entries, 'A', 'reader');

    expect(Object.keys(withoutA).every((key) => key.startsWith('B|'))).toBe(true);
    expect(replaceKhatmaHistory(withoutA, 'A', 'reader', khatmaA)).toEqual(entries);
  });

  it('round-trips format 2 and refuses format 1 or unreadable text', () => {
    const entries = replaceKhatmaHistory({}, 'A', 'reader', khatmaA);
    const stored = serializeDistributionHistory(entries);

    expect(parseDistributionHistory(stored)).toEqual(entries);
    expect(
      parseDistributionHistory(JSON.stringify({ ...JSON.parse(stored), 20425: 4 })),
    ).toEqual(entries);
    expect(parseDistributionHistory('{"20425":4}')).toBeUndefined();
    expect(parseDistributionHistory('{}')).toBeUndefined();
    expect(parseDistributionHistory('not json')).toBeUndefined();
    expect(parseDistributionHistory(serializeDistributionHistory({}))).toEqual({});
  });
});
