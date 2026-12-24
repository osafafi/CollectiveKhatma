import type { Khatma } from './types';

const DAY_MS = 86_400_000;

/** What a khatma can say about itself from its own document, nothing inferred. */
export interface KhatmaSummary {
  /** Pages the khatma covers. */
  pages: number;
  /** Members taking part in it. */
  readers: number;
  /** Distribution rounds it took. */
  rounds: number;
  /**
   * Days from its creation to its closing, a started day counting as one.
   * Unknown while it is still open, or when the two times contradict.
   */
  days?: number;
}

export function khatmaSummary(
  khatma: Pick<
    Khatma,
    'totalPages' | 'memberIds' | 'roundCount' | 'createdAt' | 'completedAt'
  >,
): KhatmaSummary {
  const span =
    khatma.completedAt === undefined ? undefined : khatma.completedAt - khatma.createdAt;
  return {
    pages: khatma.totalPages,
    readers: khatma.memberIds.length,
    rounds: khatma.roundCount,
    ...(span !== undefined && span >= 0
      ? { days: Math.max(1, Math.ceil(span / DAY_MS)) }
      : undefined),
  };
}
