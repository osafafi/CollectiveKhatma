import { deleteApp, initializeApp } from 'firebase-admin/app';
import { getFirestore, type Firestore, type Transaction } from 'firebase-admin/firestore';
import { creditedKhatmaPages, khatmaReliabilityGrade } from '../src/domain/progress';
import type { Assignment } from '../src/domain/types';

/** Read one reader's history at a consistent snapshot before initializing their grade. */
async function initializeReader(
  db: Firestore,
  tx: Transaction,
  memberId: string,
  apply: boolean,
) {
  const roster = db.collection('roster').doc(memberId);
  const history = db.collection('distributionHistory').doc(memberId);
  const [person, existing] = await tx.getAll(roster, history);
  if (!person!.exists || existing!.exists) return false;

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
  const days = creditedKhatmaPages(
    memberId,
    assignments.docs.flatMap((entry) =>
      khatmaPaths.has(entry.ref.parent.parent!.path) ? [entry.data() as Assignment] : [],
    ),
  );
  if (apply) {
    tx.create(history, { revision: 0, dailyPages: JSON.stringify(days) });
    tx.update(roster, { distributionGrade: khatmaReliabilityGrade(days) });
  }
  return true;
}

const projectId = process.argv
  .find((arg) => arg.startsWith('--project='))
  ?.slice('--project='.length);
const apply = process.argv.includes('--apply');
if (!projectId)
  throw new Error('Specify the Firestore project with --project=PROJECT_ID');
if (apply && !process.argv.includes('--confirm=BACKFILL_DISTRIBUTION_HISTORY')) {
  throw new Error('Apply requires --confirm=BACKFILL_DISTRIBUTION_HISTORY');
}

const app = initializeApp({ projectId });
try {
  const db = getFirestore(app);
  const roster = await db.collection('roster').listDocuments();
  let count = 0;
  for (const person of roster) {
    const needed = await db.runTransaction((tx) =>
      initializeReader(db, tx, person.id, apply),
    );
    if (needed) count++;
  }
  console.log(
    `${apply ? 'Initialized' : 'Would initialize'} ${count} of ${roster.length} distribution grades in ${projectId}.`,
  );
} finally {
  await deleteApp(app);
}
