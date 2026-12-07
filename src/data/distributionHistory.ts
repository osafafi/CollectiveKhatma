import { doc, type Transaction } from 'firebase/firestore';
import { creditedKhatmaPages, khatmaReliabilityGrade } from '@/domain/progress';
import type { Assignment } from '@/domain/types';
import { db } from './firebase';

export interface DistributionHistory {
  revision: number;
  /** JSON keeps the day-by-day counts out of Firestore's field indexes. */
  dailyPages: string;
}

export function distributionHistoryDoc(memberId: string) {
  return doc(db, 'distributionHistory', memberId);
}

/** Maintain the existing grade exactly when an assignment gains or loses credit. */
export async function updateDistributionHistory(
  tx: Transaction,
  before: Assignment,
  after?: Assignment,
): Promise<void> {
  const memberId = before.memberId;
  const ref = distributionHistoryDoc(memberId);
  const snap = await tx.get(ref);
  if (!snap.exists()) return;

  const stored = snap.data() as DistributionHistory;
  const days = JSON.parse(stored.dailyPages) as Record<string, number>;
  const previous = creditedKhatmaPages(memberId, [before]);
  const next = creditedKhatmaPages(memberId, after ? [after] : []);
  for (const day of new Set([...Object.keys(previous), ...Object.keys(next)])) {
    const pages = (days[day] ?? 0) - (previous[day] ?? 0) + (next[day] ?? 0);
    if (pages < 0) throw new Error('Distribution history is out of sync');
    if (pages === 0) delete days[day];
    else days[day] = pages;
  }

  tx.set(ref, { revision: stored.revision + 1, dailyPages: JSON.stringify(days) });
  tx.update(doc(db, 'roster', memberId), {
    distributionGrade: khatmaReliabilityGrade(days),
  });
}
