import { expect, it } from 'vitest';
import { activeFirst } from '@/domain/memberOrder';

it('puts active members first without changing either group’s order', () => {
  const members = [false, true, true, false, true, false].map((enabled, id) => ({
    enabled,
    id,
  }));
  expect(members.sort(activeFirst).map(({ id }) => id)).toEqual([1, 2, 4, 0, 3, 5]);
});
