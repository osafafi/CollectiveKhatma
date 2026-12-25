import { beforeEach, describe, expect, it, vi } from 'vitest';

const firestore = vi.hoisted(() => ({
  arrayUnion: vi.fn((...values: unknown[]) => ({ union: values })),
  doc: vi.fn((parent: { path?: string }, ...parts: string[]) => ({
    path: `${parent.path ?? 'db'}/${parts.join('/')}`,
  })),
}));

vi.mock('firebase/firestore', () => firestore);
vi.mock('@/data/firebase', () => ({ db: { path: 'db' } }));

import { readCoverage, recordFinishedPages } from '@/data/coverage';

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, index) => from + index);

function transaction(stored?: Record<string, unknown>) {
  return {
    get: vi.fn(async () => ({
      exists: (): boolean => stored !== undefined,
      data: () => stored,
    })),
    update: vi.fn(),
  };
}
type Tx = Parameters<typeof readCoverage>[0];

describe('personal khatma on the roster document', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reads the stored set and count, tolerating documents that predate them', async () => {
    const full = transaction({ completedPages: [3, 4], coverageCycles: 2 });
    expect(await readCoverage(full as unknown as Tx, 'p1')).toEqual({
      completedPages: [3, 4],
      coverageCycles: 2,
    });
    expect(full.get).toHaveBeenCalledWith({ path: 'db/roster/p1' });

    const legacy = transaction({ name: 'x' });
    expect(await readCoverage(legacy as unknown as Tx, 'p1')).toEqual({
      completedPages: [],
      coverageCycles: undefined,
    });
    expect(await readCoverage(transaction() as unknown as Tx, 'gone')).toBeUndefined();
  });

  it('adds finished pages to the set, as every app version does', () => {
    const tx = transaction();
    recordFinishedPages(tx as unknown as Tx, 'p1', { completedPages: [1, 2] }, [2, 3]);
    expect(tx.update).toHaveBeenCalledExactlyOnceWith(
      { path: 'db/roster/p1' },
      { completedPages: { union: [2, 3] } },
    );
  });

  it('starts the set again and counts the personal khatma when it is completed', () => {
    const tx = transaction();
    recordFinishedPages(
      tx as unknown as Tx,
      'p1',
      { completedPages: range(1, 600), coverageCycles: 1 },
      range(598, 604),
    );
    expect(tx.update).toHaveBeenCalledExactlyOnceWith(
      { path: 'db/roster/p1' },
      { completedPages: [598, 599, 600], coverageCycles: 2 },
    );
  });

  it('writes nothing for a finish without pages, and still adds for an unread roster document', () => {
    const tx = transaction();
    recordFinishedPages(tx as unknown as Tx, 'p1', { completedPages: [] }, []);
    expect(tx.update).not.toHaveBeenCalled();
    // No roster document was found: the update fails as it always did.
    recordFinishedPages(tx as unknown as Tx, 'p1', undefined, [9]);
    expect(tx.update).toHaveBeenCalledExactlyOnceWith(
      { path: 'db/roster/p1' },
      { completedPages: { union: [9] } },
    );
  });
});
