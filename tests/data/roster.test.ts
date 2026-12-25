import { beforeEach, describe, expect, it, vi } from 'vitest';

const firestore = vi.hoisted(() => ({
  collection: vi.fn(() => ({ kind: 'roster-collection' })),
  batchDelete: vi.fn(),
  batchCommit: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
  deleteField: vi.fn(),
  doc: vi.fn(() => ({ kind: 'person-document' })),
  getDocs: vi.fn(),
  onSnapshot: vi.fn(),
  orderBy: vi.fn(),
  query: vi.fn(() => ({ kind: 'membership-query' })),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  where: vi.fn(() => ({ kind: 'array-contains-filter' })),
  batchSet: vi.fn(),
  writeBatch: vi.fn(() => ({
    delete: firestore.batchDelete,
    set: firestore.batchSet,
    commit: firestore.batchCommit,
  })),
}));
const khatmas = vi.hoisted(() => ({
  collection: { kind: 'khatmas-collection' },
  removeMember: vi.fn<(khatmaId: string, memberId: string) => Promise<void>>(),
}));

vi.mock('firebase/firestore', () => firestore);
vi.mock('@/data/firebase', () => ({ db: { kind: 'db' } }));
vi.mock('@/data/khatmas', () => ({
  khatmasCol: khatmas.collection,
  removeMemberFromKhatma: khatmas.removeMember,
}));

import { addPerson, removePerson, subscribeRoster, updatePerson } from '@/data/roster';

describe('removePerson', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    firestore.getDocs.mockResolvedValue({ docs: [{ id: 'k1' }, { id: 'k2' }] });
    khatmas.removeMember.mockResolvedValue(undefined);
    firestore.batchCommit.mockResolvedValue(undefined);
  });

  it('cleans every khatma membership before deleting the roster document', async () => {
    await removePerson('person-1');

    expect(firestore.where).toHaveBeenCalledWith(
      'memberIds',
      'array-contains',
      'person-1',
    );
    expect(khatmas.removeMember.mock.calls).toEqual([
      ['k1', 'person-1'],
      ['k2', 'person-1'],
    ]);
    expect(firestore.batchDelete).toHaveBeenCalledTimes(2);
    expect(firestore.batchCommit).toHaveBeenCalledTimes(1);
    expect(khatmas.removeMember.mock.invocationCallOrder[1]).toBeLessThan(
      firestore.batchCommit.mock.invocationCallOrder[0]!,
    );
  });

  it('keeps the roster identity when any khatma cleanup fails', async () => {
    khatmas.removeMember.mockRejectedValueOnce(new Error('cleanup failed'));

    await expect(removePerson('person-1')).rejects.toThrow('cleanup failed');
    expect(firestore.batchCommit).not.toHaveBeenCalled();
  });
});

describe('subscribeRoster', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes legacy people without completedPages at the read boundary', () => {
    const unsubscribe = vi.fn();
    firestore.onSnapshot.mockImplementation((_query, onChange) => {
      onChange({
        docs: [
          {
            id: 'legacy-person',
            data: () => ({
              name: 'Legacy reader',
              pagesPerDay: 2,
              enabled: true,
              createdAt: 1,
            }),
          },
        ],
      });
      return unsubscribe;
    });
    const onChange = vi.fn();

    const result = subscribeRoster(onChange);

    expect(result).toBe(unsubscribe);
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'legacy-person', completedPages: [] }),
    ]);
  });
});

describe('names are writing only', () => {
  const person = (id: string, name: string, emoji?: string) => ({
    id,
    data: () => ({ name, ...(emoji ? { emoji } : {}) }),
  });

  beforeEach(() => {
    vi.clearAllMocks();
    firestore.deleteField.mockReturnValue('DELETE');
    firestore.batchCommit.mockResolvedValue(undefined);
    firestore.updateDoc.mockResolvedValue(undefined);
    firestore.getDocs.mockResolvedValue({
      docs: [person('p1', 'سارة'), person('p2', 'ليلى', '🌿')],
    });
  });

  it('moves an emoji typed into a new name to the emoji field', async () => {
    await addPerson({ name: ' مريم  🌸 ' });

    expect(firestore.batchSet.mock.calls[0]?.[1]).toMatchObject({
      name: 'مريم',
      emoji: '🌸',
    });
  });

  it('keeps the chosen emoji over one typed into the name', async () => {
    await addPerson({ name: 'مريم 🌸', emoji: '🌙' });

    expect(firestore.batchSet.mock.calls[0]?.[1]).toMatchObject({
      name: 'مريم',
      emoji: '🌙',
    });
  });

  it('treats a name that differs only by an emoji as taken', async () => {
    await expect(addPerson({ name: 'سارة 🌷' })).rejects.toThrow(
      /already uses this name/,
    );
    expect(firestore.batchSet).not.toHaveBeenCalled();
  });

  it('cleans a rename and gives the emoji to a person who has none', async () => {
    await updatePerson('p1', { name: 'سارة 🌷' });

    expect(firestore.updateDoc.mock.calls[0]?.[1]).toEqual({ name: 'سارة', emoji: '🌷' });
  });

  it('cleans a rename and leaves the emoji a person already chose', async () => {
    await updatePerson('p2', { name: 'ليلى 🌷' });

    expect(firestore.updateDoc.mock.calls[0]?.[1]).toEqual({ name: 'ليلى' });
  });

  it('lets the same update choose or clear the emoji', async () => {
    await updatePerson('p1', { name: 'سارة 🌷', emoji: '' });

    expect(firestore.updateDoc.mock.calls[0]?.[1]).toEqual({
      name: 'سارة',
      emoji: 'DELETE',
    });
  });
});
