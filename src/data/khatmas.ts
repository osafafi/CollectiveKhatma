import {
  arrayUnion,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  updateDoc,
  where,
  writeBatch,
  type CollectionReference,
  type Unsubscribe,
} from 'firebase/firestore';
import { releaseChunk } from '@/domain/distribution';
import { isChunkCompleted, isChunkReleased } from '@/domain/chunkStatus';
import { planRemainingPagesAssignment, removeKhatmaMember } from '@/domain/assignment';
import type { Assignment, Khatma, MemberCapacity } from '@/domain/types';
import { assignmentDoc, assignmentsCol, emptyAssignment } from './assignments';
import { updateDistributionHistory } from './distributionHistory';
import { db } from './firebase';

/** Firestore collection handle for khatmas. */
export const khatmasCol: CollectionReference = collection(db, 'khatmas');

/** Live-subscribe to all khatmas, newest first (both apps subscribe to all). */
export function subscribeKhatmas(
  onChange: (khatmas: Khatma[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const q = query(khatmasCol, orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) =>
      onChange(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Khatma, 'id'>) }))),
    (error) => onError?.(error),
  );
}

/** Read one khatma once (undefined if not found). */
export async function getKhatma(id: string): Promise<Khatma | undefined> {
  const snap = await getDoc(doc(khatmasCol, id));
  return snap.exists()
    ? { id: snap.id, ...(snap.data() as Omit<Khatma, 'id'>) }
    : undefined;
}

/**
 * Everything the caller provides to create a khatma (the rest is stamped here).
 * `createdAt` is optional — pass it to backfill a series' real start date
 * (REQUIREMENTS §8); omit it to stamp "now".
 */
export type CreateKhatmaInput = Omit<
  Khatma,
  'id' | 'createdAt' | 'status' | 'completedAt' | 'roundCount' | 'lastDistributionDate'
> & { createdAt?: number };

export class FullQuranKhatmaRequiredError extends Error {
  constructor() {
    super('createKhatma: new khatmas must contain Quran pages 1 through 604');
    this.name = 'FullQuranKhatmaRequiredError';
  }
}

/**
 * Create a khatma together with one EMPTY assignment doc per member, atomically
 * in a single batch (REQUIREMENTS §5). Pages are handed out later by
 * distribution rounds, so assignments start with no chunks. New khatmas always
 * use full scope with the exact initial pool of Quran pages 1 through 604. For a new
 * series mint `seriesId` with `crypto.randomUUID()` and use `seriesNumber: 1`;
 * to continue a series pass the existing `seriesId` and the next number.
 * Returns the new khatma id.
 */
export async function createKhatma(input: CreateKhatmaInput): Promise<string> {
  if (
    input.scope.kind !== 'full' ||
    input.totalPages !== 604 ||
    input.remainingPages.length !== 604 ||
    input.remainingPages.some((page, index) => page !== index + 1)
  ) {
    throw new FullQuranKhatmaRequiredError();
  }
  const khatmaRef = doc(khatmasCol);
  const batch = writeBatch(db);

  // Build explicitly (never spread a possibly-undefined field — Firestore
  // rejects undefined field values).
  batch.set(khatmaRef, {
    seriesId: input.seriesId,
    seriesName: input.seriesName,
    seriesNumber: input.seriesNumber,
    totalPages: input.totalPages,
    scope: input.scope,
    memberIds: input.memberIds,
    remainingPages: input.remainingPages,
    roundCount: 0,
    duaReciterId: input.duaReciterId,
    capacities: input.capacities,
    ...(input.imageName?.trim() ? { imageName: input.imageName.trim() } : {}),
    status: 'active',
    createdAt: input.createdAt ?? Date.now(),
  });

  const col = assignmentsCol(khatmaRef.id);
  for (const memberId of input.memberIds) {
    batch.set(doc(col, memberId), emptyAssignment(memberId));
  }

  await batch.commit();
  return khatmaRef.id;
}

/**
 * Update editable khatma fields (REQUIREMENTS §8): status, du3a
 * reciter, and the admin-editable series metadata — name, number, creation
 * date, and per-member capacities. To rename a whole series use
 * {@link renameSeries} (this only touches one khatma doc).
 */
export function updateKhatma(
  id: string,
  changes: Partial<
    Pick<
      Khatma,
      | 'status'
      | 'duaReciterId'
      | 'seriesName'
      | 'seriesNumber'
      | 'createdAt'
      | 'capacities'
    >
  >,
): Promise<void> {
  return updateDoc(doc(khatmasCol, id), changes);
}

/**
 * Rename a whole series: set `seriesName` on every khatma sharing `seriesId`
 * (REQUIREMENTS §8). Keeps `findSeriesByName` and the displayed titles correct —
 * renaming a single khatma would split the series.
 */
export async function renameSeries(seriesId: string, newName: string): Promise<void> {
  const snap = await getDocs(query(khatmasCol, where('seriesId', '==', seriesId)));
  if (snap.empty) return;
  const batch = writeBatch(db);
  snap.forEach((d) => batch.update(d.ref, { seriesName: newName }));
  await batch.commit();
}

/** Assign one public-folder image (or the empty placeholder choice) across a series. */
export async function setSeriesImage(seriesId: string, imageName: string): Promise<void> {
  const snap = await getDocs(query(khatmasCol, where('seriesId', '==', seriesId)));
  if (snap.empty) return;
  const batch = writeBatch(db);
  snap.forEach((entry) =>
    batch.update(entry.ref, imageName ? { imageName } : { imageName: deleteField() }),
  );
  await batch.commit();
}

/**
 * Manually mark a khatma completed (REQUIREMENTS §7) — the admin's backstop;
 * distribution normally flips this automatically once every page is read.
 */
export function completeKhatma(id: string): Promise<void> {
  return updateDoc(doc(khatmasCol, id), { status: 'completed', completedAt: Date.now() });
}

/**
 * Add a roster member to a running khatma (REQUIREMENTS §5): joins the member
 * list, records their per-khatma capacity, and creates their empty
 * assignment doc — they get their first chunk at the next distribution, with no
 * warning penalty.
 */
export async function addMemberToKhatma(
  khatmaId: string,
  memberId: string,
  capacity: MemberCapacity,
): Promise<void> {
  await runTransaction(db, async (tx) => {
    const ref = assignmentDoc(khatmaId, memberId);
    const assignment = await tx.get(ref);
    tx.update(doc(khatmasCol, khatmaId), {
      memberIds: arrayUnion(memberId),
      [`capacities.${memberId}`]: capacity,
    });
    if (!assignment.exists()) tx.set(ref, emptyAssignment(memberId));
  });
}

/**
 * Return a member's unread pages to the pool at the admin's discretion
 * (REQUIREMENTS §5) — the manual replacement for the old automatic reclaim.
 * Marks their pending chunk `released`, merges its pages back into
 * `remainingPages`, and resets their streak, in one transaction.
 */
export async function releaseMemberChunk(
  khatmaId: string,
  memberId: string,
): Promise<void> {
  await runTransaction(db, async (tx) => {
    const kRef = doc(khatmasCol, khatmaId);
    const aRef = assignmentDoc(khatmaId, memberId);
    const kSnap = await tx.get(kRef);
    const aSnap = await tx.get(aRef);
    if (!kSnap.exists() || !aSnap.exists()) return;
    const khatma = kSnap.data() as Omit<Khatma, 'id'>;
    const assignment = aSnap.data() as Assignment;
    const release = releaseChunk(assignment, khatma.remainingPages);
    if (!release) return;
    const releasedAt = Date.now();
    const rounds = assignment.rounds.map((c) =>
      release.rounds.includes(c.round) &&
      !isChunkReleased(c) &&
      !isChunkCompleted(assignment, c)
        ? {
            ...c,
            status: 'released' as const,
            released: true as const,
            releasedAt,
            releaseReason: 'admin-release',
          }
        : c,
    );
    const released = { ...assignment, rounds, missedStreak: release.missedStreak };
    await updateDistributionHistory(tx, memberId, [{ khatmaId, assignment: released }]);
    tx.update(kRef, { remainingPages: release.remainingPages });
    tx.set(aRef, released);
  });
}

/**
 * Assign every page still in an active khatma's pool to one current
 * participant as a new manual round. The khatma and assignment move together
 * transactionally, so no page can be duplicated or orphaned under contention.
 */
export async function assignRemainingPages(
  khatmaId: string,
  memberId: string,
  date: string,
): Promise<void> {
  const assignedAt = Date.now();
  await runTransaction(db, async (tx) => {
    const kRef = doc(khatmasCol, khatmaId);
    const aRef = assignmentDoc(khatmaId, memberId);
    const [kSnap, aSnap] = await Promise.all([tx.get(kRef), tx.get(aRef)]);
    if (!kSnap.exists()) {
      throw new Error(`assignRemainingPages: khatma ${khatmaId} not found`);
    }

    const khatma = kSnap.data() as Omit<Khatma, 'id'>;
    const assignment = aSnap.exists() ? (aSnap.data() as Assignment) : undefined;
    const plan = planRemainingPagesAssignment(
      khatma,
      assignment,
      memberId,
      date,
      `manual-remainder:${assignedAt}:${memberId}`,
    );
    if (!plan) return;

    tx.update(kRef, {
      remainingPages: plan.remainingPages,
      roundCount: plan.roundCount,
      lastDistributionDate: date,
    });
    tx.set(aRef, plan.assignment);
  });
}

/**
 * Remove a member from a khatma at any time (REQUIREMENTS §8): returns their
 * outstanding (non-released) pages to the pool so no page is orphaned
 * (invariant #1), drops them from `memberIds` and `capacities`, and deletes
 * their assignment doc — all in one transaction. Any pages they had already
 * read return to the pool to be re-read, the only invariant-safe removal.
 */
export async function removeMemberFromKhatma(
  khatmaId: string,
  memberId: string,
): Promise<void> {
  await runTransaction(db, async (tx) => {
    const kRef = doc(khatmasCol, khatmaId);
    const aRef = assignmentDoc(khatmaId, memberId);
    const kSnap = await tx.get(kRef);
    const aSnap = await tx.get(aRef);
    if (!kSnap.exists()) return;
    const khatma = kSnap.data() as Omit<Khatma, 'id'>;
    const assignment = aSnap.exists() ? (aSnap.data() as Assignment) : undefined;
    if (assignment?.rounds.length) {
      await updateDistributionHistory(tx, memberId, [{ khatmaId }]);
    }
    tx.update(kRef, removeKhatmaMember(khatma, assignment, memberId));
    if (aSnap.exists()) tx.delete(aRef);
  });
}

/**
 * Remove a khatma's assignments and their reliability credit together. Delete
 * the khatma last so a partially completed deletion can be retried safely.
 */
export async function deleteKhatma(id: string): Promise<void> {
  const assignments = await getDocs(assignmentsCol(id));
  const wirdCompletions = await getDocs(
    collection(doc(khatmasCol, id), 'wirdCompletions'),
  );
  for (const entry of assignments.docs) {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(entry.ref);
      if (!snap.exists()) return;
      const assignment = snap.data() as Assignment;
      if (assignment.rounds.length) {
        await updateDistributionHistory(tx, assignment.memberId, [{ khatmaId: id }]);
      }
      tx.delete(entry.ref);
    });
  }
  const childRefs = wirdCompletions.docs.map((entry) => entry.ref);
  // A long-lived Wird can have more than Firestore's 500-write batch limit.
  for (let start = 0; start < childRefs.length; start += 450) {
    const batch = writeBatch(db);
    for (const ref of childRefs.slice(start, start + 450)) batch.delete(ref);
    await batch.commit();
  }
  const finalBatch = writeBatch(db);
  finalBatch.delete(doc(khatmasCol, id));
  await finalBatch.commit();
}
