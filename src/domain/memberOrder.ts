import type { Person } from './types';

/** Stable sort keeps the source order within both groups. */
export function activeFirst(
  left: Pick<Person, 'enabled'>,
  right: Pick<Person, 'enabled'>,
) {
  return Number(right.enabled) - Number(left.enabled);
}
