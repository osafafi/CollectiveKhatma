import { deleteApp, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Firestore, type Transaction } from 'firebase-admin/firestore';
import {
  distributionHistoryGrade,
  replaceKhatmaHistory,
  serializeDistributionHistory,
  type DistributionHistoryEntries,
} from '../src/domain/readingStreak';
import type { Assignment } from '../src/domain/types';

/**
 * Rebuild one reader's planner history in format 2 from their whole assignment
 * history, at a consistent snapshot, and set the matching grade. Safe to re-run:
 * every run derives the same entries and only bumps the revision.
 */
async function rebuildReader(
  db: Firestore,
  tx: Transaction,
  memberId: string,
  apply: boolean,
): Promise<{ before?: number; after: number } | undefined> {
  const roster = db.collection('roster').doc(memberId);
  const history = db.collection('distributionHistory').doc(memberId);
  const [person, existing] = await tx.getAll(roster, history);
  if (!person!.exists) return undefined;

  const assignments = await tx.get(
    db.collectionGroup('assignments').where('memberId', '==', memberId),
  );
  const parentRefs = new Map(
    assignments.docs.map((entry) => {
      const parent = entry.ref.parent.parent!;
      return [parent.path, parent] as const;
    }),
  );
  const parentSnaps = parentRefs.size > 0 ? await tx.getAll(...parentRefs.values()) : [];
  const khatmaPaths = new Set(
    parentSnaps
      .filter(
        (snap) =>
          snap.exists &&
          snap.ref.parent.path === 'khatmas' &&
          snap.get('kind') !== 'wird',
      )
      .map((snap) => snap.ref.path),
  );
  let entries: DistributionHistoryEntries = {};
  for (const entry of assignments.docs) {
    const khatma = entry.ref.parent.parent!;
    if (!khatmaPaths.has(khatma.path)) continue;
    entries = replaceKhatmaHistory(
      entries,
      khatma.id,
      memberId,
      entry.data() as Assignment,
    );
  }
  const grade = distributionHistoryGrade(entries);
  if (apply) {
    const revision = existing!.exists ? Number(existing!.get('revision') ?? -1) + 1 : 0;
    tx.set(history, { revision, dailyPages: serializeDistributionHistory(entries) });
    tx.update(roster, { distributionGrade: grade });
  }
  const before = person!.get('distributionGrade') as number | undefined;
  return { ...(before !== undefined ? { before } : {}), after: grade };
}

const projectId = process.argv
  .find((arg) => arg.startsWith('--project='))
  ?.slice('--project='.length);
const apply = process.argv.includes('--apply');
if (!projectId)
  throw new Error('Specify the Firestore project with --project=PROJECT_ID');
if (apply && !process.argv.includes('--confirm=REBUILD_DISTRIBUTION_HISTORY')) {
  throw new Error('Apply requires --confirm=REBUILD_DISTRIBUTION_HISTORY');
}

const app = initializeApp({ projectId });
try {
  const db = getFirestore(app);
  const roster = await db.collection('roster').listDocuments();
  let count = 0;
  for (const person of roster) {
    const result = await db.runTransaction((tx) =>
      rebuildReader(db, tx, person.id, apply),
    );
    if (!result) continue;
    count++;
    console.log(`${person.id}: ${result.before ?? '—'} -> ${result.after}`);
  }
  console.log(
    `${apply ? 'Rebuilt' : 'Would rebuild'} ${count} of ${roster.length} distribution histories in ${projectId}.`,
  );
} finally {
  await deleteApp(app);
}
