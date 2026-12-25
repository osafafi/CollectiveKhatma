import {
  screen,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminExperience } from '@/app/admin/AdminApp';
import { writeOperations, type WriteOperations } from '@/app/operations';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import type { QuranIndex, Surah } from '@/content/quran/types';
import type { Assignment, Khatma, Person, RoundChunk } from '@/domain/types';
import {
  renderWithAppProviders,
  type RenderWithAppProvidersOptions,
} from '../support/reactTestHarness';

// The detail page loads surah names for the capacity selects; mock the loader.
const loader = vi.hoisted(() => ({
  getQuranIndex: vi.fn<() => Promise<QuranIndex>>(),
  getSurahs: vi.fn<() => Promise<Surah[]>>(),
}));
vi.mock('@/content/quran/loader', () => loader);

const INDEX: QuranIndex = {
  totalPages: 604,
  surahToPages: { 1: [1, 2], 2: [3, 4], 3: [5, 6] },
  juzToPages: { 1: [1, 6] },
};
const SURAHS: Surah[] = [
  {
    id: 1,
    name: 'الفاتحة',
    pageStart: 1,
    pageEnd: 2,
    versesCount: 7,
    bismillahPre: false,
    revelation: 'meccan',
  },
  {
    id: 2,
    name: 'Al-Baqarah',
    pageStart: 3,
    pageEnd: 4,
    versesCount: 286,
    bismillahPre: true,
    revelation: 'medinan',
  },
  {
    id: 3,
    name: 'Ali Imran',
    pageStart: 5,
    pageEnd: 6,
    versesCount: 200,
    bismillahPre: true,
    revelation: 'medinan',
  },
];

const amina: Person = {
  id: 'p1',
  name: 'Amina',
  completedPages: [],
  pagesPerDay: 2,
  enabled: true,
  createdAt: 1,
};
const maryam: Person = { ...amina, id: 'p2', name: 'Maryam' };
const zaynab: Person = { ...amina, id: 'p3', name: 'Zaynab' };

function makeKhatma(id: string, overrides: Partial<Khatma> = {}): Khatma {
  return {
    id,
    seriesId: 'ahl',
    seriesName: 'أهل القرآن',
    seriesNumber: 1,
    totalPages: 6,
    scope: { kind: 'range', fromPage: 1, toPage: 6 },
    memberIds: [amina.id],
    capacities: { [amina.id]: { pages: 2, surahs: 0, juz: 0 } },
    duaReciterId: amina.id,
    status: 'active',
    remainingPages: [3, 4, 5, 6],
    roundCount: 1,
    createdAt: Date.UTC(2026, 6, 1),
    ...overrides,
  };
}

function round(roundNumber: number, pages: number[]): RoundChunk {
  return {
    round: roundNumber,
    date: '2026-07-14',
    pages,
    loosePages: [...pages],
    redistributedPages: [],
  };
}

function makeAssignment(
  memberId: string,
  rounds: RoundChunk[] = [],
  doneByRound: Record<number, number> = {},
  missedStreak = 0,
): Assignment {
  return { memberId, rounds, doneByRound, missedStreak };
}

/** Stub every khatma-detail mutation so tests never reach Firestore. */
function mockOperations() {
  return {
    ...writeOperations,
    renameSeries: vi.fn<WriteOperations['renameSeries']>().mockResolvedValue(undefined),
    setSeriesImage: vi
      .fn<WriteOperations['setSeriesImage']>()
      .mockResolvedValue(undefined),
    updateKhatma: vi.fn<WriteOperations['updateKhatma']>().mockResolvedValue(undefined),
    completeKhatma: vi
      .fn<WriteOperations['completeKhatma']>()
      .mockResolvedValue(undefined),
    deleteKhatma: vi.fn<WriteOperations['deleteKhatma']>().mockResolvedValue(undefined),
    addMemberToKhatma: vi
      .fn<WriteOperations['addMemberToKhatma']>()
      .mockResolvedValue(undefined),
    assignRemainingPages: vi
      .fn<WriteOperations['assignRemainingPages']>()
      .mockResolvedValue(undefined),
    updatePerson: vi.fn<WriteOperations['updatePerson']>().mockResolvedValue(undefined),
    releaseMemberChunk: vi
      .fn<WriteOperations['releaseMemberChunk']>()
      .mockResolvedValue(undefined),
    removeMemberFromKhatma: vi
      .fn<WriteOperations['removeMemberFromKhatma']>()
      .mockResolvedValue(undefined),
    markRoundDone: vi.fn<WriteOperations['markRoundDone']>().mockResolvedValue(undefined),
    clearRoundDone: vi
      .fn<WriteOperations['clearRoundDone']>()
      .mockResolvedValue(undefined),
    clearWarning: vi.fn<WriteOperations['clearWarning']>().mockResolvedValue(undefined),
  };
}

function renderDetail(
  id: string,
  data: RenderWithAppProvidersOptions['data'],
  options: Omit<RenderWithAppProvidersOptions, 'route' | 'data' | 'operations'> = {},
) {
  const operations = mockOperations();
  const harness = renderWithAppProviders(<AdminExperience />, {
    route: `/khatmas/${id}`,
    data,
    ...options,
    operations,
  });
  return { ...harness, operations };
}

describe('admin Khatma detail', () => {
  beforeEach(() => {
    localStorage.clear();
    loader.getQuranIndex.mockReset();
    loader.getQuranIndex.mockResolvedValue(INDEX);
    loader.getSurahs.mockReset();
    loader.getSurahs.mockResolvedValue(SURAHS);
  });

  it('shows loading before khatmas arrive and not-found once loaded', () => {
    const loading = renderDetail('missing', { roster: [amina], khatmas: [] });
    expect(screen.getByText(strings.common.loading)).toBeVisible();
    loading.unmount();

    renderDetail('missing', { roster: [amina], khatmas: [makeKhatma('other')] });
    expect(screen.getByText(strings.admin.noActive)).toBeVisible();
  });

  it('renders the header, status, and facts for an active khatma', () => {
    renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k', { roundCount: 3, lastDistributionDate: '2026-07-10' })],
      assignments: { k: [makeAssignment(amina.id)] },
    });
    expect(screen.getByRole('heading', { name: 'أهل القرآن 1' })).toBeVisible();
    expect(screen.getByText(strings.admin.statusActive)).toBeVisible();
    expect(
      screen.getByText(new RegExp(`${strings.admin.lastDistribution}: \u20662026-07-10`)),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: strings.admin.pageMapHeading }),
    ).toBeVisible();
  });

  it('keeps held ranges exact and gates detail preparation on legacy history', async () => {
    const { user, subscriptions } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k'), makeKhatma('past', { status: 'completed' })],
      assignments: { k: [makeAssignment(amina.id, [round(1, [1, 2]), round(2, [5])])] },
    });
    const row = screen.getByRole('button', { name: /Amina/, expanded: false });
    expect(row).toHaveTextContent('1–2، 5');
    expect(row).toHaveTextContent(strings.admin.chunkPending);
    expect(screen.queryByRole('switch')).toBeNull();
    const prepare = screen.getByRole('button', { name: strings.admin.prepareNextRound });
    expect(prepare).toBeDisabled();
    expect(
      screen.getByRole('button', { name: strings.admin.adjustCurrentRound }),
    ).toBeEnabled();
    subscriptions.assignment('past').emit([]);
    await waitFor(() => expect(prepare).toBeEnabled());
    await user.click(prepare);
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('saves edits through renameSeries + updateKhatma and shows the saved status', async () => {
    const { user, operations } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k')],
      assignments: { k: [makeAssignment(amina.id)] },
    });

    await user.click(screen.getByText(strings.admin.editKhatmaHeading));
    const nameField = screen.getByLabelText(strings.admin.seriesNamePlaceholder);
    await user.clear(nameField);
    await user.type(nameField, 'أهل الذكر');
    await user.click(screen.getByRole('button', { name: strings.admin.saveKhatma }));

    await waitFor(() =>
      expect(operations.renameSeries).toHaveBeenCalledWith('ahl', 'أهل الذكر'),
    );
    expect(await screen.findByText(strings.admin.saved)).toBeVisible();
  });

  it('assigns edited public artwork to the whole khatma series', async () => {
    const { user, operations } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k')],
      assignments: { k: [makeAssignment(amina.id)] },
    });
    await user.click(screen.getByText(strings.admin.editKhatmaHeading));
    await user.click(
      screen.getByRole('button', { name: strings.admin.chooseSeriesImage }),
    );
    const dialog = screen.getByRole('dialog', {
      name: strings.admin.seriesImageGalleryHeading,
    });
    await user.click(within(dialog).getByRole('button', { name: 'green-arch.svg' }));
    await user.click(
      within(dialog).getByRole('button', { name: strings.common.confirm }),
    );
    await waitForElementToBeRemoved(() =>
      screen.queryByRole('dialog', { name: strings.admin.seriesImageGalleryHeading }),
    );
    await user.click(screen.getByRole('button', { name: strings.admin.saveKhatma }));

    await waitFor(() =>
      expect(operations.setSeriesImage).toHaveBeenCalledWith('ahl', 'green-arch.svg'),
    );
    expect(await screen.findByText(strings.admin.saved)).toBeVisible();
  });

  it('toggles a member chunk done via markRoundDone', async () => {
    const { user, operations } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k')],
      assignments: { k: [makeAssignment(amina.id, [round(1, [1, 2])])] },
    });
    await user.click(screen.getByRole('button', { name: /Amina/, expanded: false }));

    await user.click(screen.getByRole('button', { name: strings.admin.markDone }));
    expect(operations.markRoundDone).toHaveBeenCalledWith('k', 'p1', 1, ['k']);
  });

  it('lets the admin toggle page holding for a khatma member', async () => {
    const { user, operations } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k')],
      assignments: { k: [makeAssignment(amina.id)] },
    });
    await user.click(screen.getByRole('button', { name: /Amina/, expanded: false }));

    const holdSwitch = screen.getByRole('switch', {
      name: `${strings.personal.holdPages}: ${amina.name}`,
    });

    expect(holdSwitch).not.toBeChecked();
    await user.click(holdSwitch);
    expect(operations.updatePerson).toHaveBeenCalledWith(amina.id, {
      holdPages: true,
    });
  });

  it('clears a member warning across the series active khatmas', async () => {
    const { user, operations } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k')],
      assignments: { k: [makeAssignment(amina.id, [round(1, [1, 2])], {}, 1)] },
    });
    await user.click(screen.getByRole('button', { name: /Amina/, expanded: false }));

    await user.click(screen.getByRole('button', { name: strings.admin.clearWarning }));
    expect(operations.clearWarning).toHaveBeenCalledWith(['k'], 'p1');
  });

  it('returns a pending chunk to the pool only after confirmation', async () => {
    const { user, operations } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k')],
      assignments: { k: [makeAssignment(amina.id, [round(1, [1, 2])])] },
    });
    await user.click(screen.getByRole('button', { name: /Amina/, expanded: false }));

    await user.click(screen.getByRole('button', { name: strings.admin.returnToPool }));
    await user.click(screen.getByRole('button', { name: strings.common.confirm }));
    expect(operations.releaseMemberChunk).toHaveBeenCalledWith('k', 'p1');
  });

  it('saves a member capacity edit through updateKhatma (applies on the button)', async () => {
    const { user, operations } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k')],
      assignments: { k: [makeAssignment(amina.id, [round(1, [1, 2])])] },
    });
    await user.click(screen.getByRole('button', { name: /Amina/, expanded: false }));

    await user.click(screen.getByRole('combobox', { name: strings.admin.capacityJuz }));
    await user.click(
      within(screen.getByRole('listbox')).getByRole('option', {
        name: toWesternDigits(30),
      }),
    );
    await user.click(
      screen.getByRole('button', {
        name: `${strings.admin.saveCapacity}: ${amina.name}`,
      }),
    );
    // The selected Juz number is written, rather than a quantity.
    expect(operations.updateKhatma).toHaveBeenCalledWith('k', {
      capacities: { p1: { pages: 2, surahs: 0, juz: 30 } },
    });
  });

  it('offers only Surahs that are still fully unread in this khatma', async () => {
    const finishedAt = Date.UTC(2026, 6, 14);
    const { user } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k', { remainingPages: [4, 5, 6] })],
      assignments: {
        k: [makeAssignment(amina.id, [round(1, [1, 2, 3])], { 1: finishedAt })],
      },
    });
    await user.click(screen.getByRole('button', { name: /Amina/, expanded: false }));

    await user.click(
      screen.getByRole('combobox', { name: strings.admin.capacitySurahs }),
    );
    const options = within(screen.getByRole('listbox'));

    expect(
      options.queryByRole('option', {
        name: `${toWesternDigits(1)}. ${SURAHS[0]!.name}`,
      }),
    ).toBeNull();
    expect(
      options.queryByRole('option', {
        name: `${toWesternDigits(2)}. ${SURAHS[1]!.name}`,
      }),
    ).toBeNull();
    expect(
      options.getByRole('option', { name: `${toWesternDigits(3)}. ${SURAHS[2]!.name}` }),
    ).toBeVisible();
  });

  it('adds a candidate member through addMemberToKhatma', async () => {
    const { user, operations } = renderDetail('k', {
      roster: [amina, maryam],
      khatmas: [makeKhatma('k')],
      assignments: { k: [makeAssignment(amina.id)] },
    });

    await user.click(screen.getByRole('button', { name: strings.admin.addMember }));
    expect(operations.addMemberToKhatma).toHaveBeenCalledWith('k', 'p2', {
      pages: 2,
      surahs: 0,
      juz: 0,
    });
  });

  it('does not show disabled roster people who are outside this khatma', () => {
    const pausedMaryam = { ...maryam, enabled: false };
    renderDetail('k', {
      roster: [pausedMaryam, amina],
      khatmas: [makeKhatma('k')],
      assignments: { k: [makeAssignment(amina.id)] },
    });

    expect(
      screen.queryByText(
        (content, element) =>
          element?.tagName === 'SPAN' && content.includes(pausedMaryam.name),
      ),
    ).toBeNull();
  });

  it('waits for the complete roster snapshot, then removes legacy ghosts everywhere', async () => {
    const activeGhost = makeKhatma('k', {
      memberIds: ['ghost-active'],
      capacities: { 'ghost-active': { pages: 2, surahs: 0, juz: 0 } },
      duaReciterId: 'ghost-active',
    });
    const completedGhost = makeKhatma('old', {
      status: 'completed',
      memberIds: ['ghost-completed'],
      capacities: { 'ghost-completed': { pages: 2, surahs: 0, juz: 0 } },
      duaReciterId: 'ghost-completed',
    });
    const harness = renderDetail('k', { khatmas: [activeGhost, completedGhost] });

    expect(harness.operations.removeMemberFromKhatma).not.toHaveBeenCalled();
    expect(screen.queryByText('ghost-active')).toBeNull();

    harness.subscriptions.roster.emit([]);

    await waitFor(() => {
      expect(harness.operations.removeMemberFromKhatma).toHaveBeenCalledTimes(2);
    });
    expect(harness.operations.removeMemberFromKhatma).toHaveBeenCalledWith(
      'k',
      'ghost-active',
    );
    expect(harness.operations.removeMemberFromKhatma).toHaveBeenCalledWith(
      'old',
      'ghost-completed',
    );
  });

  it('places a disabled participant after active members and before the separated add form', async () => {
    const pausedMaryam = { ...maryam, enabled: false };
    const khatma = makeKhatma('k', {
      memberIds: [pausedMaryam.id, amina.id],
      capacities: {
        [pausedMaryam.id]: { pages: 3, surahs: 0, juz: 0 },
        [amina.id]: { pages: 2, surahs: 0, juz: 0 },
      },
    });
    const { user, operations } = renderDetail('k', {
      roster: [pausedMaryam, amina, zaynab],
      khatmas: [khatma],
      assignments: { k: [makeAssignment(amina.id)] },
    });

    const activeName = screen.getByText(
      (content, element) => element?.tagName === 'SPAN' && content.includes(amina.name),
    );
    const pausedName = screen.getByText(
      (content, element) =>
        element?.tagName === 'SPAN' && content.includes(pausedMaryam.name),
    );
    const separator = screen.getByRole('separator');
    const addMember = screen.getByRole('combobox', { name: strings.admin.addMember });
    expect(
      activeName.compareDocumentPosition(pausedName) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      pausedName.compareDocumentPosition(separator) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      separator.compareDocumentPosition(addMember) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await user.click(pausedName);
    expect(pausedName).toHaveStyle({ textDecoration: 'line-through' });

    await user.click(
      screen.getByRole('button', {
        name: strings.admin.enable,
      }),
    );
    expect(operations.updatePerson).toHaveBeenCalledWith(pausedMaryam.id, {
      enabled: true,
    });
  });

  it('completes and deletes the khatma only after confirmation', async () => {
    const { user, operations } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k')],
      assignments: { k: [makeAssignment(amina.id)] },
    });

    await user.click(screen.getByRole('button', { name: strings.admin.markComplete }));
    await user.click(screen.getByRole('button', { name: strings.common.confirm }));
    expect(operations.completeKhatma).toHaveBeenCalledWith('k');

    // Wait for the first dialog's exit transition to lift the root `aria-hidden`.
    await user.click(await screen.findByRole('button', { name: strings.admin.remove }));
    await user.click(screen.getByRole('button', { name: strings.common.confirm }));
    expect(operations.deleteKhatma).toHaveBeenCalledWith('k');
  });

  it('assigns the whole remaining pool to the remembered admin selection', async () => {
    const administrator: Person = {
      ...amina,
      id: 'ELHROjNnSMgIWMnZKLYH',
      name: 'Admin',
    };
    const khatma = makeKhatma('k', {
      memberIds: [administrator.id, maryam.id],
      capacities: {
        [administrator.id]: { pages: 2, surahs: 0, juz: 0 },
        [maryam.id]: { pages: 2, surahs: 0, juz: 0 },
      },
      duaReciterId: administrator.id,
      remainingPages: [603, 604],
    });
    const { user, operations } = renderDetail('k', {
      roster: [administrator, maryam],
      khatmas: [khatma],
      assignments: {
        k: [makeAssignment(administrator.id), makeAssignment(maryam.id)],
      },
    });

    expect(
      screen.getByRole('combobox', { name: strings.admin.remainingAssigneeLabel }),
    ).toHaveTextContent('Admin');
    await user.click(
      screen.getByRole('button', { name: strings.admin.assignRemainingButton }),
    );
    expect(screen.getByRole('dialog')).toHaveTextContent('Admin');
    await user.click(screen.getByRole('button', { name: strings.common.confirm }));

    expect(operations.assignRemainingPages).toHaveBeenCalledWith(
      'k',
      administrator.id,
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    );
  });

  it('starts the next khatma by opening a prefilled create form on the list route', async () => {
    const { user } = renderDetail('k', {
      roster: [amina],
      khatmas: [makeKhatma('k', { seriesName: 'أهل القرآن', memberIds: [amina.id] })],
      assignments: { k: [makeAssignment(amina.id)] },
    });

    await user.click(screen.getByRole('button', { name: strings.admin.startNext }));

    // Jumped to #/khatmas with the create form open and prefilled from the khatma.
    const nameField = await screen.findByLabelText(strings.admin.seriesNamePlaceholder);
    expect(nameField).toHaveValue('أهل القرآن');
    expect(screen.getByRole('checkbox', { name: amina.name })).toBeChecked();
    expect(
      screen.getByRole('button', { name: strings.admin.createButton }),
    ).toBeVisible();
  });

  it('logs who read which pages and when, dropping recalled and cleared pages', async () => {
    const evening = new Date(2026, 9, 13, 21, 5).getTime();
    const midnight = new Date(2026, 9, 12, 0, 7).getTime();
    const khatma = makeKhatma('k', {
      memberIds: [amina.id, maryam.id],
      capacities: {
        [amina.id]: { pages: 2, surahs: 0, juz: 0 },
        [maryam.id]: { pages: 2, surahs: 0, juz: 0 },
      },
      remainingPages: [],
      roundCount: 2,
    });
    const recalled: RoundChunk = {
      ...round(1, [5, 6]),
      status: 'released',
      released: true,
    };
    const { user, subscriptions } = renderDetail('k', {
      roster: [amina, maryam],
      khatmas: [khatma],
      assignments: {
        k: [
          makeAssignment(amina.id, [round(1, [1, 2]), round(2, [3, 4])], { 1: midnight }),
          makeAssignment(
            maryam.id,
            [recalled, { ...round(2, [5, 6]), completedAt: evening }],
            {
              2: evening,
            },
          ),
        ],
      },
    });

    const heading = screen.getByRole('heading', {
      name: strings.admin.readingLogHeading,
    });
    const disclosure = heading.closest('details')!;
    expect(disclosure).not.toHaveAttribute('open');
    expect(within(disclosure).getByText('2')).toBeInTheDocument();
    await user.click(heading);
    expect(disclosure).toHaveAttribute('open');

    const rows = within(
      within(disclosure).getByRole('list', { name: strings.admin.readingLogHeading }),
    ).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    // Newest completion first; the recalled round-1 chunk and the pending round never log.
    expect(rows[0]).toHaveTextContent('Maryam');
    expect(rows[0]).toHaveTextContent(`${strings.admin.roundWord} 2 · 5–6`);
    expect(within(rows[0]!).getByText('13/10/26 @ 09:05 PM')).toHaveAttribute(
      'dir',
      'ltr',
    );
    expect(rows[1]).toHaveTextContent('Amina');
    expect(rows[1]).toHaveTextContent(`${strings.admin.roundWord} 1 · 1–2`);
    expect(within(rows[1]!).getByText('12/10/26 @ 12:07 AM')).toBeVisible();

    // The admin clears Maryam's done mark: her line disappears from the log.
    subscriptions
      .assignment('k')
      .emit([
        makeAssignment(amina.id, [round(1, [1, 2]), round(2, [3, 4])], { 1: midnight }),
        makeAssignment(maryam.id, [recalled, { ...round(2, [5, 6]), status: 'pending' }]),
      ]);
    expect(within(disclosure).getAllByRole('listitem')).toHaveLength(1);
    expect(within(disclosure).queryByText('Maryam')).toBeNull();

    subscriptions
      .assignment('k')
      .emit([makeAssignment(amina.id), makeAssignment(maryam.id)]);
    expect(within(disclosure).getByText(strings.admin.readingLogEmpty)).toBeVisible();
  });

  it('shows only start-next and history for a completed khatma', async () => {
    const { user } = renderDetail('k', {
      roster: [amina],
      khatmas: [
        makeKhatma('k', {
          status: 'completed',
          completedAt: Date.UTC(2026, 6, 12),
          duaReciterId: amina.id,
        }),
      ],
      assignments: { k: [makeAssignment(amina.id)] },
    });

    expect(screen.getByRole('button', { name: strings.admin.startNext })).toBeVisible();
    expect(screen.queryByRole('button', { name: strings.admin.markComplete })).toBeNull();
    expect(screen.queryByText(strings.admin.membersProgress)).toBeNull();

    // Series history is the last card, after the reading log, and starts collapsed.
    const history = screen
      .getByRole('heading', { name: strings.admin.historyHeading })
      .closest('details')!;
    const log = screen
      .getByRole('heading', { name: strings.admin.readingLogHeading })
      .closest('details')!;
    expect(log.compareDocumentPosition(history)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(history.nextElementSibling).toBeNull();
    expect(history).not.toHaveAttribute('open');
    expect(within(history).getByText('1')).toBeInTheDocument();
    const line = within(history).getByText(
      new RegExp(`${strings.admin.completedOn} 2026-07-12`),
    );
    expect(line).not.toBeVisible();

    // The completed khatma appears in its own series history with the reciter.
    await user.click(screen.getByRole('heading', { name: strings.admin.historyHeading }));
    expect(history).toHaveAttribute('open');
    expect(line).toBeVisible();
    expect(line).toHaveTextContent(`${strings.admin.reciterIs}: ${amina.name}`);
  });
});
