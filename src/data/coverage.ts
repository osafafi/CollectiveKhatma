import { arrayUnion, doc, type Transaction } from 'firebase/firestore';
import { advanceCoverage, type CoverageState } from '@/domain/coverageCycle';
import { db } from './firebase';

/**
 * A member's personal khatma as the roster document holds it, read inside a
 * transaction. Firestore wants every read before the first write, so callers
 * read this up front and hand it to {@link recordFinishedPages} later.
 * `undefined` when the member has no roster document.
 */
export async function readCoverage(
  tx: Transaction,
  memberId: string,
): Promise<CoverageState | undefined> {
  const snap = await tx.get(doc(db, 'roster', memberId));
  if (!snap.exists()) return undefined;
  const stored = snap.data() as Partial<CoverageState>;
  return {
    completedPages: stored.completedPages ?? [],
    coverageCycles: stored.coverageCycles,
  };
}

/**
 * Credit finished pages to the member's personal khatma (`completedPages`).
 * Normally the pages are added to the set, exactly as older app versions do.
 * When they complete the set, it starts again and `coverageCycles` goes up by
 * one (`advanceCoverage`).
 */
export function recordFinishedPages(
  tx: Transaction,
  memberId: string,
  coverage: CoverageState | undefined,
  pages: readonly number[],
): void {
  if (pages.length === 0) return;
  const personRef = doc(db, 'roster', memberId);
  const next = coverage ? advanceCoverage(coverage, pages) : undefined;
  if (next?.startedNewCycle) {
    tx.update(personRef, {
      completedPages: next.completedPages,
      coverageCycles: next.coverageCycles,
    });
    return;
  }
  tx.update(personRef, { completedPages: arrayUnion(...pages) });
}
