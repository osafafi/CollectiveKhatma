import { describe, expect, it } from 'vitest';
import { KHATMA_DUA_WINDOW_DAYS, owesKhatmaDua } from '@/domain/khatmaDua';
import type { Assignment, Khatma } from '@/domain/types';

const DAY_MS = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 11, 24, 12);

const done: Assignment = {
  memberId: 'reciter',
  rounds: [
    {
      round: 1,
      date: '2026-12-20',
      pages: [1, 2],
      loosePages: [1, 2],
      redistributedPages: [],
    },
  ],
  doneByRound: { 1: NOW - DAY_MS },
  missedStreak: 0,
};
const pending: Assignment = { ...done, memberId: 'other', doneByRound: {} };

function khatma(overrides: Partial<Khatma> = {}): Khatma {
  return {
    id: 'k',
    seriesId: 's',
    seriesName: 'Series',
    seriesNumber: 1,
    totalPages: 4,
    scope: { kind: 'range', fromPage: 1, toPage: 4 },
    memberIds: ['reciter', 'other'],
    capacities: {},
    duaReciterId: 'reciter',
    status: 'active',
    remainingPages: [],
    roundCount: 1,
    createdAt: 1,
    ...overrides,
  };
}

const owes = (
  overrides: Partial<Khatma>,
  assignments: readonly Assignment[] | undefined,
  memberId = 'reciter',
) => owesKhatmaDua({ khatma: khatma(overrides), memberId, assignments, now: NOW });

describe('owesKhatmaDua', () => {
  it('asks the reciter once an active khatma is fully read', () => {
    expect(owes({}, [done, { ...done, memberId: 'other' }])).toBe(true);
  });

  it('waits while a chunk is pending or pages remain in the pool', () => {
    expect(owes({}, [done, pending])).toBe(false);
    expect(owes({ remainingPages: [3, 4] }, [done])).toBe(false);
  });

  it('never trusts assignments that have not loaded or are empty', () => {
    expect(owes({}, undefined)).toBe(false);
    expect(owes({}, [])).toBe(false);
  });

  it('keeps asking after the khatma is closed, for a limited time', () => {
    const closedAt = (daysAgo: number) =>
      owes({ status: 'completed', completedAt: NOW - daysAgo * DAY_MS }, undefined);

    expect(closedAt(0)).toBe(true);
    expect(closedAt(KHATMA_DUA_WINDOW_DAYS)).toBe(true);
    expect(closedAt(KHATMA_DUA_WINDOW_DAYS + 1)).toBe(false);
    // A device clock behind the server must not hide a fresh completion.
    expect(closedAt(-1)).toBe(true);
  });

  it('ignores closed khatmas that were abandoned or carry no completion time', () => {
    expect(owes({ status: 'completed' }, undefined)).toBe(false);
    expect(
      owes({ status: 'completed', completedAt: NOW, remainingPages: [4] }, undefined),
    ).toBe(false);
    expect(owes({ status: 'archived', completedAt: NOW }, undefined)).toBe(false);
  });

  it('asks only the designated reciter who is still a member, never for a Wird', () => {
    const everyone = [done, { ...done, memberId: 'other' }];
    expect(owes({}, everyone, 'other')).toBe(false);
    expect(owes({ duaReciterId: '' }, everyone, '')).toBe(false);
    expect(owes({ memberIds: ['other'] }, everyone)).toBe(false);
    expect(owes({ kind: 'wird' }, everyone)).toBe(false);
  });
});
