/** Who is owed the du'a of khatm al-Quran, and for how long (REQUIREMENTS §7). */

import { khatmaProgress } from './progress';
import type { Assignment, Khatma } from './types';
import { isKhatma } from './wird';

/**
 * How long a finished khatma keeps asking its reciter for the du'a. A khatma
 * flips to `completed` at the next distribution, often minutes after its last
 * page is read, so the reciter must still be asked afterwards. The limit only
 * keeps a new device from replaying every khatma they ever closed.
 */
export const KHATMA_DUA_WINDOW_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1_000;

export interface KhatmaDuaInput {
  khatma: Pick<
    Khatma,
    | 'kind'
    | 'status'
    | 'duaReciterId'
    | 'memberIds'
    | 'totalPages'
    | 'remainingPages'
    | 'completedAt'
  >;
  memberId: string;
  /**
   * The khatma's assignments once their listener has answered; undefined
   * before that. An unanswered listener has no pending chunk to show, which
   * must not read as "everything is read".
   */
  assignments: readonly Assignment[] | undefined;
  /** Epoch ms the member is looking at the app. */
  now: number;
}

/**
 * True when this member is the khatma's designated reciter and the khatma has
 * been fully read: either it is still active with every chunk done, or it was
 * completed within {@link KHATMA_DUA_WINDOW_DAYS}. Whether the member already
 * acknowledged it is the caller's business (it is per device).
 */
export function owesKhatmaDua({
  khatma,
  memberId,
  assignments,
  now,
}: KhatmaDuaInput): boolean {
  if (
    !isKhatma(khatma) ||
    memberId === '' ||
    khatma.duaReciterId !== memberId ||
    !khatma.memberIds.includes(memberId)
  ) {
    return false;
  }

  if (khatma.status === 'active') {
    return (
      assignments !== undefined &&
      assignments.length > 0 &&
      khatmaProgress(khatma, assignments).complete
    );
  }

  if (khatma.status === 'completed') {
    // An admin can close a khatma early; one with pages still in the pool was
    // abandoned, not read.
    if (khatma.remainingPages.length > 0 || khatma.completedAt === undefined) {
      return false;
    }
    // A device clock behind the server yields a negative age: still recent.
    return now - khatma.completedAt <= KHATMA_DUA_WINDOW_DAYS * DAY_MS;
  }

  return false;
}
