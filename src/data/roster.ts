import {
  collection,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_PAGES_PER_DAY, type Person } from '@/domain/types';
import { splitNameEmoji } from '@/domain/personAppearance';
import { isNameUnique } from '@/domain/validation';
import { db } from './firebase';
import { distributionHistoryDoc, newDistributionHistory } from './distributionHistory';
import { khatmasCol, removeMemberFromKhatma } from './khatmas';

export const rosterCol = collection(db, 'roster');

type StoredPerson = Omit<Person, 'id' | 'completedPages'> & {
  /** Legacy roster documents predate lifetime page tracking. */
  completedPages?: number[];
};

function personFromSnapshot(id: string, stored: StoredPerson): Person {
  return {
    id,
    ...stored,
    completedPages: stored.completedPages ?? [],
  };
}

/** A latest-roster duplicate guard so UI validation failures stay friendly. */
export class DuplicatePersonNameError extends Error {
  constructor() {
    super('A roster member already uses this name');
    this.name = 'DuplicatePersonNameError';
  }
}

/**
 * Refuses a name someone else in the latest roster already uses. Answers the
 * emoji the excluded person has right now, read from the same snapshot.
 */
async function assertNameAvailable(
  name: string,
  excludedId?: string,
): Promise<string | undefined> {
  const snap = await getDocs(rosterCol);
  const people = snap.docs
    .filter((entry) => entry.id !== excludedId)
    .map((entry) => ({ name: String(entry.data().name ?? '') }));
  if (!isNameUnique(name, people)) throw new DuplicatePersonNameError();
  const own: unknown = snap.docs.find((entry) => entry.id === excludedId)?.data().emoji;
  return typeof own === 'string' && own.trim() ? own.trim() : undefined;
}

/**
 * Live-subscribe to the global roster, ordered by name. Returns an unsubscribe
 * function. Realtime listeners are the reason Firestore was chosen
 * (REQUIREMENTS §3).
 */
export function subscribeRoster(
  onChange: (people: Person[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const q = query(rosterCol, orderBy('name'));
  return onSnapshot(
    q,
    (snap) =>
      onChange(
        snap.docs.map((entry) =>
          personFromSnapshot(entry.id, entry.data() as StoredPerson),
        ),
      ),
    (error) => onError?.(error),
  );
}

/**
 * Add a person to the roster. The admin sets their daily page capacity
 * (`pagesPerDay`) at creation; new people start enabled. Returns the new id.
 */
export async function addPerson(
  input: Pick<Person, 'name'> & Partial<Pick<Person, 'note' | 'emoji' | 'pagesPerDay'>>,
): Promise<string> {
  // A name is writing only: an emoji typed into it becomes the person's emoji
  // (unless one was chosen), so the avatar is never drawn twice.
  const typed = splitNameEmoji(input.name);
  const name = typed.name;
  const emoji = input.emoji?.trim() || typed.emoji;
  await assertNameAvailable(name);
  const ref = doc(rosterCol);
  const batch = writeBatch(db);
  batch.set(ref, {
    name,
    ...(input.note ? { note: input.note } : {}),
    ...(emoji ? { emoji } : {}),
    completedPages: [],
    distributionGrade: 0,
    pagesPerDay: input.pagesPerDay ?? DEFAULT_PAGES_PER_DAY,
    enabled: true,
    holdPages: false,
    createdAt: Date.now(),
  });
  batch.set(distributionHistoryDoc(ref.id), newDistributionHistory());
  await batch.commit();
  return ref.id;
}

/**
 * Update a person's editable fields: name/note (the name is kept writing only,
 * see `addPerson`), their daily capacity
 * (`pagesPerDay`, adjustable any time), and `enabled` (temporarily pausing them
 * from assignment without removing them — REQUIREMENTS §5+).
 */
export async function updatePerson(
  id: string,
  changes: Partial<
    Pick<Person, 'name' | 'note' | 'emoji' | 'pagesPerDay' | 'enabled' | 'holdPages'>
  >,
): Promise<void> {
  const typed = changes.name === undefined ? undefined : splitNameEmoji(changes.name);
  const name = typed?.name;
  const currentEmoji =
    name === undefined ? undefined : await assertNameAvailable(name, id);
  const { emoji, ...otherChanges } = changes;
  // An emoji typed into the name moves to the emoji field, unless the person
  // already has one or this same update chooses one.
  const movedEmoji =
    typed?.emoji && !('emoji' in changes) && !currentEmoji ? typed.emoji : undefined;
  await updateDoc(doc(rosterCol, id), {
    ...otherChanges,
    ...(name === undefined ? {} : { name }),
    ...('emoji' in changes
      ? { emoji: emoji?.trim() ? emoji.trim() : deleteField() }
      : movedEmoji
        ? { emoji: movedEmoji }
        : {}),
  });
}

/** Rename through the duplicate-guarded person update path. */
export function renamePerson(id: string, name: string): Promise<void> {
  return updatePerson(id, { name });
}

/**
 * Remove a person from every khatma before deleting their roster identity.
 * Keeping the roster document until every khatma cleanup succeeds means a
 * partial failure can never leave a raw member id behind in the UI.
 */
export async function removePerson(id: string): Promise<void> {
  const memberships = await getDocs(
    query(khatmasCol, where('memberIds', 'array-contains', id)),
  );
  for (const membership of memberships.docs) {
    await removeMemberFromKhatma(membership.id, id);
  }
  const batch = writeBatch(db);
  batch.delete(doc(rosterCol, id));
  batch.delete(distributionHistoryDoc(id));
  await batch.commit();
}
