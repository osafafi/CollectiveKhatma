import { doc, type Transaction } from 'firebase/firestore';
import {
  distributionHistoryGrade,
  parseDistributionHistory,
  replaceKhatmaHistory,
  serializeDistributionHistory,
} from '@/domain/readingStreak';
import type { Assignment } from '@/domain/types';
import { db } from './firebase';

export interface DistributionHistory {
  revision: number;
  /**
   * Format-2 JSON of per-khatma round entries (see `readingStreak.ts`). The
   * field keeps its original name because the security rules allow only it.
   */
  dailyPages: string;
}

export function distributionHistoryDoc(memberId: string) {
  return doc(db, 'distributionHistory', memberId);
}

/** The history document a newly added reader starts with. */
export function newDistributionHistory(): DistributionHistory {
  return { revision: 0, dailyPages: serializeDistributionHistory({}) };
}

export interface DistributionHistoryChange {
  khatmaId: string;
  /** The assignment as it will be written; omit when it is being deleted. */
  assignment?: Assignment;
}

/**
 * Re-derive the changed khatmas' share of a reader's planner grade, in the same
 * transaction as the assignment write. Call it before any write. A reader with
 * no history document has no indexed grade yet. A format-1 document only gets
 * its revision bumped (rules require that whenever done marks change) until the
 * rebuild script upgrades it. Never throws on stale data: a derived statistic
 * must not block a member's finish.
 */
export async function updateDistributionHistory(
  tx: Transaction,
  memberId: string,
  changes: readonly DistributionHistoryChange[],
): Promise<void> {
  const ref = distributionHistoryDoc(memberId);
  const snap = await tx.get(ref);
  if (!snap.exists()) return;

  const stored = snap.data() as DistributionHistory;
  let entries = parseDistributionHistory(stored.dailyPages);
  if (!entries) {
    tx.set(ref, { revision: stored.revision + 1, dailyPages: stored.dailyPages });
    return;
  }
  for (const change of changes) {
    entries = replaceKhatmaHistory(entries, change.khatmaId, memberId, change.assignment);
  }
  tx.set(ref, {
    revision: stored.revision + 1,
    dailyPages: serializeDistributionHistory(entries),
  });
  tx.update(doc(db, 'roster', memberId), {
    distributionGrade: distributionHistoryGrade(entries),
  });
}
