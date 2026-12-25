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
import type { Khatma, Person } from '@/domain/types';
import {
  renderWithAppProviders,
  type RenderWithAppProvidersOptions,
} from '../support/reactTestHarness';
import { todayIso } from '@/app/admin/todayIso';
import { TOKENS } from '@/theme/tokens';

// The create form loads Surah names for capacity selects; mock the Quran loaders
// so jsdom tests stay offline.
const loader = vi.hoisted(() => ({
  getQuranIndex: vi.fn<() => Promise<QuranIndex>>(),
  getSurahs: vi.fn<() => Promise<Surah[]>>(),
}));
vi.mock('@/content/quran/loader', () => loader);

const INDEX: QuranIndex = {
  totalPages: 604,
  surahToPages: { 1: [1, 1], 2: [2, 49] },
  juzToPages: { 1: [1, 21] },
};
const SURAHS: Surah[] = [
  {
    id: 1,
    name: 'الفاتحة',
    pageStart: 1,
    pageEnd: 1,
    versesCount: 7,
    bismillahPre: false,
    revelation: 'meccan',
  },
  {
    id: 2,
    name: 'البقرة',
    pageStart: 2,
    pageEnd: 49,
    versesCount: 286,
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

function makeKhatma(id: string, overrides: Partial<Khatma> = {}): Khatma {
  return {
    id,
    seriesId: `series-${id}`,
    seriesName: `سلسلة ${id}`,
    seriesNumber: 1,
    totalPages: 6,
    scope: { kind: 'range', fromPage: 1, toPage: 6 },
    memberIds: [amina.id],
    capacities: {
      [amina.id]: { pages: 2, surahs: 0, juz: 0 },
      [maryam.id]: { pages: 2, surahs: 0, juz: 0 },
    },
    duaReciterId: amina.id,
    status: 'active',
    remainingPages: [1, 2, 3, 4, 5, 6],
    roundCount: 1,
    createdAt: Date.UTC(2026, 6, 1),
    ...overrides,
  };
}

function mockOperations(): WriteOperations & {
  createKhatma: ReturnType<typeof vi.fn>;
  createWird: ReturnType<typeof vi.fn>;
  setSeriesImage: ReturnType<typeof vi.fn>;
} {
  return {
    ...writeOperations,
    createKhatma: vi
      .fn<WriteOperations['createKhatma']>()
      .mockResolvedValue('new-khatma'),
    createWird: vi.fn<WriteOperations['createWird']>().mockResolvedValue('new-wird'),
    setSeriesImage: vi
      .fn<WriteOperations['setSeriesImage']>()
      .mockResolvedValue(undefined),
  };
}

function renderKhatmas(
  data: RenderWithAppProvidersOptions['data'],
  options: Omit<RenderWithAppProvidersOptions, 'route' | 'data'> = {},
) {
  const operations =
    (options.operations as ReturnType<typeof mockOperations>) ?? mockOperations();
  const harness = renderWithAppProviders(<AdminExperience />, {
    route: '/khatmas',
    data,
    ...options,
    operations,
  });
  return { ...harness, operations: operations as ReturnType<typeof mockOperations> };
}

describe('admin Khatmas list/create', () => {
  beforeEach(() => {
    loader.getQuranIndex.mockReset();
    loader.getQuranIndex.mockResolvedValue(INDEX);
    loader.getSurahs.mockReset();
    loader.getSurahs.mockResolvedValue(SURAHS);
  });

  it('lists ongoing khatmas and only the terminal round of a fully ended series', () => {
    const active = makeKhatma('act', {
      seriesId: 'ongoing',
      seriesName: 'سلسلة نشطة',
      seriesNumber: 2,
      createdAt: Date.UTC(2026, 6, 1),
    });
    const hiddenCompleted = makeKhatma('ongoing-done', {
      seriesId: 'ongoing',
      seriesName: 'سلسلة نشطة',
      status: 'completed',
      seriesNumber: 1,
      createdAt: Date.UTC(2026, 5, 1),
    });
    const olderEnded = makeKhatma('ended-old', {
      seriesId: 'ended',
      seriesName: 'سلسلة مكتملة',
      status: 'completed',
      seriesNumber: 1,
      createdAt: Date.UTC(2026, 5, 1),
    });
    const terminalEnded = makeKhatma('ended-latest', {
      seriesId: 'ended',
      seriesName: 'سلسلة مكتملة',
      status: 'completed',
      seriesNumber: 2,
      createdAt: Date.UTC(2026, 5, 15),
    });
    renderKhatmas({
      roster: [amina],
      khatmas: [olderEnded, hiddenCompleted, terminalEnded, active],
    });

    // The list card no longer repeats the hero's title; scope by the route
    // section instead of a named region.
    const list = document.querySelector('[data-route="khatmas"]') as HTMLElement;
    const links = within(list).getAllByRole('link');
    // Active sorts first; only the latest completed entry of the ended series remains.
    expect(links).toHaveLength(2);
    expect(links[0]).toHaveTextContent('سلسلة نشطة');
    expect(links[1]).toHaveTextContent('سلسلة مكتملة');
    expect(links[0]).toHaveAttribute('href', '#/khatmas/act');
    expect(links[1]).toHaveAttribute('href', '#/khatmas/ended-latest');

    expect(within(links[0]!).queryByText(strings.admin.statusActive)).toBeNull();
    expect(links[0]).toHaveTextContent(strings.admin.roundWord + ' 1');
    expect(links[0]).toHaveTextContent(strings.admin.waitingCount);
    expect(within(links[1]!).getByText(strings.admin.statusCompleted)).toBeVisible();
    // Completed always reads 100%; the fresh active khatma reads 0%.
    expect(within(links[1]!).getByText('100٪')).toBeVisible();
    expect(within(links[0]!).getByText('0٪')).toBeVisible();
  });

  it('shows separate empty states for khatmas and Wirds', () => {
    renderKhatmas({ roster: [amina], khatmas: [] });
    const list = document.querySelector('[data-route="khatmas"]') as HTMLElement;
    expect(within(list).getByText(strings.admin.emptyKhatmasList)).toBeVisible();
    expect(within(list).getByText(strings.admin.emptyWirdsList)).toBeVisible();
  });

  it('groups khatmas and Wirds in independently collapsible sections', async () => {
    const khatma = makeKhatma('khatma', { seriesName: 'ختمة العائلة' });
    const wird = makeKhatma('wird', {
      kind: 'wird',
      seriesName: 'ورد الصباح والمساء',
      completionCount: 13,
    });
    const { user } = renderKhatmas({ roster: [amina], khatmas: [wird, khatma] });
    const khatmas = screen.getByRole('heading', {
      name: strings.admin.khatmasListHeading,
    });
    const wirds = screen.getByRole('heading', { name: strings.admin.wirdsListHeading });
    const khatmaSection = khatmas.closest('details')!;
    const wirdSection = wirds.closest('details')!;
    expect(within(khatmaSection).getAllByRole('link')).toHaveLength(1);
    expect(within(khatmaSection).getByRole('link')).toHaveTextContent(khatma.seriesName);
    const wirdLink = within(wirdSection).getByRole('link');
    expect(wirdLink).toHaveTextContent(wird.seriesName);
    expect(within(wirdLink).getByText(`${wird.seriesName} 1`)).toHaveStyle({
      whiteSpace: 'nowrap',
    });
    expect(wirdLink).toHaveTextContent('13 ' + strings.member.wirdDaysCompleted);
    expect(wirdLink).not.toHaveTextContent(strings.admin.statusActive);
    await user.click(wirds);
    expect(wirdSection).not.toHaveAttribute('open');
    expect(khatmaSection).toHaveAttribute('open');
    await user.click(wirds);
    expect(wirdSection).toHaveAttribute('open');
  });

  it('gates the create form behind a button and keeps the draft across cancel', async () => {
    const { user } = renderKhatmas({ roster: [amina], khatmas: [] });

    expect(screen.queryByLabelText(strings.admin.seriesNamePlaceholder)).toBeNull();
    await user.click(screen.getByRole('button', { name: strings.admin.createNewButton }));

    const nameField = screen.getByLabelText(strings.admin.seriesNamePlaceholder);
    await user.type(nameField, 'أهل القرآن');

    // Cancel hides the form but the lifted draft survives a reopen.
    await user.click(screen.getByRole('button', { name: strings.admin.cancel }));
    expect(screen.queryByLabelText(strings.admin.seriesNamePlaceholder)).toBeNull();
    await user.click(screen.getByRole('button', { name: strings.admin.createNewButton }));
    expect(screen.getByLabelText(strings.admin.seriesNamePlaceholder)).toHaveValue(
      'أهل القرآن',
    );
  });

  it('shows Western scope digits and selects or clears the roster including paused people', async () => {
    const { user } = renderKhatmas({
      roster: [{ ...maryam, enabled: false }, amina],
      khatmas: [],
    });
    await user.click(screen.getByRole('button', { name: strings.admin.createNewButton }));
    expect(screen.getByText(/من 1 إلى 604/)).toBeVisible();
    expect(screen.getByLabelText(strings.admin.createdDateLabel)).toHaveValue(todayIso());
    await user.click(screen.getByRole('button', { name: strings.admin.selectEveryone }));
    expect(screen.getByText(/2 \/ 2/)).toBeVisible();
    const choices = screen.getAllByRole('checkbox');
    expect(choices[0]).toHaveAccessibleName(amina.name);
    expect(choices[1]).toHaveAccessibleName(
      `${maryam.name} (${strings.admin.disabledBadge})`,
    );
    expect(within(choices[1]!.closest('label')!).getByText(maryam.name)).toHaveStyle({
      textDecoration: 'line-through',
    });
    expect(screen.getByRole('checkbox', { name: /Maryam/ })).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: /Maryam/ }).closest('label'),
    ).toHaveTextContent(strings.admin.disabledBadge);
    await user.click(screen.getByRole('button', { name: strings.admin.clearSelection }));
    expect(screen.getByText(/0 \/ 2/)).toBeVisible();
    expect(screen.getByRole('checkbox', { name: amina.name })).not.toBeChecked();
  });
  it('validates a blank name and an empty member selection before writing', async () => {
    const { user, operations } = renderKhatmas({ roster: [amina], khatmas: [] });
    await user.click(screen.getByRole('button', { name: strings.admin.createNewButton }));

    // Blank name.
    await user.click(screen.getByRole('button', { name: strings.admin.createButton }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      strings.admin.seriesNameRequired,
    );
    expect(operations.createKhatma).not.toHaveBeenCalled();

    // Named but no members selected.
    await user.type(
      screen.getByLabelText(strings.admin.seriesNamePlaceholder),
      'أهل القرآن',
    );
    await user.click(screen.getByRole('button', { name: strings.admin.createButton }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      strings.admin.selectMembers,
    );
    expect(operations.createKhatma).not.toHaveBeenCalled();
  });

  it('creates a brand-new series (full scope, solo capacity default) and resets', async () => {
    const { user, operations } = renderKhatmas({ roster: [amina], khatmas: [] });
    await user.click(screen.getByRole('button', { name: strings.admin.createNewButton }));

    expect(screen.getByText(strings.admin.fullQuranOnly)).toBeVisible();

    await user.type(
      screen.getByLabelText(strings.admin.seriesNamePlaceholder),
      'أهل القرآن',
    );
    await user.click(screen.getByRole('checkbox', { name: amina.name }));
    await user.click(screen.getByRole('button', { name: /Amina/, expanded: false }));
    await user.click(screen.getByRole('combobox', { name: strings.admin.capacityJuz }));
    await user.click(
      within(screen.getByRole('listbox')).getByRole('option', {
        name: toWesternDigits(30),
      }),
    );
    await user.click(screen.getByRole('button', { name: strings.admin.createButton }));

    await waitFor(() => expect(operations.createKhatma).toHaveBeenCalledTimes(1));
    const input = operations.createKhatma.mock.calls[0]![0];
    expect(input).toMatchObject({
      seriesName: 'أهل القرآن',
      seriesNumber: 1,
      memberIds: ['p1'],
      scope: { kind: 'full' },
      duaReciterId: 'p1',
      // The dropdown stores the selected Juz number, not a quantity.
      capacities: { p1: { pages: 0, surahs: 0, juz: 30 } },
    });
    expect(input.totalPages).toBe(604);
    expect(input.remainingPages).toHaveLength(604);

    // The form resets and closes on success.
    expect(
      screen.getByRole('button', { name: strings.admin.createNewButton }),
    ).toBeVisible();
  });

  it('selects optional public artwork from the image-grid modal', async () => {
    const { user, operations } = renderKhatmas({ roster: [amina], khatmas: [] });
    await user.click(screen.getByRole('button', { name: strings.admin.createNewButton }));
    await user.type(
      screen.getByLabelText(strings.admin.seriesNamePlaceholder),
      'أهل القرآن',
    );
    await user.click(screen.getByRole('checkbox', { name: amina.name }));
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
    await user.click(screen.getByRole('button', { name: strings.admin.createButton }));

    await waitFor(() => expect(operations.createKhatma).toHaveBeenCalledTimes(1));
    expect(operations.createKhatma.mock.calls[0]![0]).toMatchObject({
      imageName: 'green-arch.svg',
    });
  });

  it('creates a single-member Surah Wird without using khatma distribution', async () => {
    const { user, operations } = renderKhatmas({
      roster: [amina, maryam],
      khatmas: [],
    });
    await user.click(screen.getByRole('button', { name: strings.admin.createNewButton }));
    await user.click(
      screen.getByRole('combobox', { name: strings.admin.seriesTypeLabel }),
    );
    await user.click(
      within(screen.getByRole('listbox')).getByRole('option', {
        name: strings.admin.typeWird,
      }),
    );
    expect(
      screen.getByRole('dialog', { name: strings.admin.createWirdHeading }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: strings.admin.createWirdHeading }),
    ).toHaveStyle({ backgroundImage: TOKENS.light.wirdHeroGrad });
    await user.type(
      screen.getByLabelText(strings.admin.wirdNamePlaceholder),
      'ورد الملك',
    );
    await user.click(
      screen.getByRole('combobox', { name: strings.admin.wirdMemberLabel }),
    );
    await user.click(
      within(screen.getByRole('listbox')).getByRole('option', { name: amina.name }),
    );
    const picker = screen.getByRole('button', { name: strings.admin.findSurah });
    expect(picker).toHaveAttribute('aria-expanded', 'false');
    await user.click(picker);
    await user.type(screen.getByRole('searchbox'), 'فاتحة');
    expect(screen.queryByRole('checkbox', { name: /البقرة/ })).toBeNull();
    await user.click(
      await screen.findByRole('checkbox', {
        name: `${toWesternDigits(1)}. ${SURAHS[0]!.name}`,
      }),
    );
    await user.click(picker);
    expect(screen.getByRole('button', { name: /الفاتحة/ })).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: strings.admin.createWirdButton }),
    );

    await waitFor(() => expect(operations.createWird).toHaveBeenCalledTimes(1));
    expect(operations.createKhatma).not.toHaveBeenCalled();
    expect(operations.createWird.mock.calls[0]![0]).toMatchObject({
      seriesName: 'ورد الملك',
      seriesNumber: 1,
      memberId: amina.id,
      scope: { kind: 'surahs', surahIds: [1] },
      pages: [1],
    });
  });

  it('continues an existing series when the name matches, with the next number', async () => {
    const existing = makeKhatma('first', {
      seriesId: 'ahl',
      seriesName: 'أهل القرآن',
      seriesNumber: 1,
    });
    const { user, operations } = renderKhatmas({
      roster: [amina, maryam],
      khatmas: [existing],
    });
    await user.click(screen.getByRole('button', { name: strings.admin.createNewButton }));
    await user.type(
      screen.getByLabelText(strings.admin.seriesNamePlaceholder),
      'أهل القرآن',
    );

    // The continuation note announces the next number.
    expect(screen.getByText(`${strings.admin.continuesSeries} 2`)).toBeVisible();

    await user.click(screen.getByRole('checkbox', { name: amina.name }));
    await user.click(screen.getByRole('button', { name: strings.admin.createButton }));

    await waitFor(() => expect(operations.createKhatma).toHaveBeenCalledTimes(1));
    expect(operations.createKhatma.mock.calls[0]![0]).toMatchObject({
      seriesId: 'ahl',
      seriesName: 'أهل القرآن',
      seriesNumber: 2,
    });
  });

  it('applies an explicit placeholder choice across a continued series', async () => {
    const existing = makeKhatma('first', {
      seriesId: 'ahl',
      seriesName: 'أهل القرآن',
      imageName: 'green-arch.svg',
    });
    const { user, operations } = renderKhatmas({
      roster: [amina],
      khatmas: [existing],
    });
    await user.click(screen.getByRole('button', { name: strings.admin.createNewButton }));
    await user.type(
      screen.getByLabelText(strings.admin.seriesNamePlaceholder),
      'أهل القرآن',
    );
    await user.click(screen.getByRole('checkbox', { name: amina.name }));
    await user.click(
      screen.getByRole('button', { name: strings.admin.chooseSeriesImage }),
    );
    const dialog = screen.getByRole('dialog', {
      name: strings.admin.seriesImageGalleryHeading,
    });
    await user.click(
      within(dialog).getByRole('button', { name: strings.admin.useSeriesPlaceholder }),
    );
    await user.click(
      within(dialog).getByRole('button', { name: strings.common.confirm }),
    );
    await waitForElementToBeRemoved(() =>
      screen.queryByRole('dialog', { name: strings.admin.seriesImageGalleryHeading }),
    );
    await user.click(screen.getByRole('button', { name: strings.admin.createButton }));

    await waitFor(() =>
      expect(operations.setSeriesImage).toHaveBeenCalledWith('ahl', ''),
    );
    const input = operations.createKhatma.mock.calls[0]![0];
    expect(input).not.toHaveProperty('imageName');
  });
});
