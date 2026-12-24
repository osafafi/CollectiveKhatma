import { describe, expect, it } from 'vitest';
import { khatmaSummary } from '@/domain/khatmaSummary';

const DAY = 86_400_000;
const base = {
  totalPages: 604,
  memberIds: ['a', 'b', 'c'],
  roundCount: 9,
  createdAt: 1_000_000,
};

describe('khatma summary', () => {
  it('reads pages, members and rounds straight off the khatma', () => {
    expect(khatmaSummary(base)).toEqual({ pages: 604, readers: 3, rounds: 9 });
  });

  it('counts a started day as a day once the khatma has closed', () => {
    const closedAfter = (span: number) =>
      khatmaSummary({ ...base, completedAt: base.createdAt + span }).days;
    expect(closedAfter(0)).toBe(1);
    expect(closedAfter(DAY)).toBe(1);
    expect(closedAfter(DAY + 1)).toBe(2);
    expect(closedAfter(8.2 * DAY)).toBe(9);
  });

  it('leaves the length out when the times contradict each other', () => {
    expect(
      khatmaSummary({ ...base, completedAt: base.createdAt - 1 }),
    ).not.toHaveProperty('days');
  });
});
