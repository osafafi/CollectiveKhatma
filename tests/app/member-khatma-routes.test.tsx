import { act, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemberIdentityBoundary } from '@/app/member/MemberIdentityBoundary';
import { MemberExperience as MemberRoutesExperience } from '@/app/member/MemberApp';
import { writeOperations, type WriteOperations } from '@/app/operations';
import { TOKENS } from '@/theme/tokens';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import { ReleasedChunkError } from '@/data/assignments';
import { seriesTitle } from '@/domain/series';
import type { Assignment, Khatma, Person, RoundChunk } from '@/domain/types';
import { localDateIso } from '@/domain/wird';
import {
  renderWithAppProviders,
  type RenderWithAppProvidersOptions,
} from '../support/reactTestHarness';

const amina: Person = {
  id: 'person-1',
  name: 'Amina',
  completedPages: [],
  pagesPerDay: 2,
  enabled: true,
  createdAt: 1,
};

const maryam: Person = { ...amina, id: 'person-2', name: 'Maryam' };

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

function makeAssignment(
  memberId: string,
  rounds: RoundChunk[] = [],
  doneByRound: Record<number, number> = {},
  missedStreak = 0,
): Assignment {
  return { memberId, rounds, doneByRound, missedStreak };
}

function makeWird(id: string, overrides: Partial<Khatma> = {}): Khatma {
  return makeKhatma(id, {
    kind: 'wird',
    seriesName: 'ورد الصباح',
    scope: { kind: 'dua' },
    totalPages: 0,
    remainingPages: [],
    capacities: { [amina.id]: { pages: 0, surahs: 0, juz: 0 } },
    duaReciterId: '',
    roundCount: 0,
    completionCount: 0,
    pastMemberIds: [],
    wirdDuaText: 'اللهم افتح لنا أبواب رحمتك',
    ...overrides,
  });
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

function TestMemberExperience() {
  return (
    <MemberIdentityBoundary>
      <MemberRoutesExperience />
    </MemberIdentityBoundary>
  );
}

function renderMember(options: RenderWithAppProvidersOptions = {}) {
  localStorage.setItem('khatma.memberId', amina.id);
  return renderWithAppProviders(<TestMemberExperience />, options);
}

describe('member khatma routes', () => {
  beforeEach(() => localStorage.clear());

  it('renders one relevant card per active series and targets the pending khatma', async () => {
    const first = makeKhatma('first', {
      seriesId: 'shared',
      seriesName: 'أهل القرآن',
      seriesNumber: 1,
      totalPages: 4,
      remainingPages: [],
      imageName: 'green-arch.svg',
      createdAt: 1,
    });
    const latest = makeKhatma('latest', {
      seriesId: 'shared',
      seriesName: 'أهل القرآن',
      seriesNumber: 2,
      createdAt: 2,
    });
    const done = makeKhatma('done', {
      seriesId: 'solo',
      seriesName: 'الختمة الفردية',
      totalPages: 1,
      remainingPages: [],
      createdAt: 3,
    });
    const irrelevant = makeKhatma('irrelevant', {
      memberIds: [maryam.id],
      createdAt: 4,
    });
    const completed = makeKhatma('completed', {
      seriesId: 'shared',
      status: 'completed',
      memberIds: [amina.id, maryam.id],
      duaReciterId: maryam.id,
      completedAt: Date.UTC(2026, 5, 30),
      imageName: 'green-arch.svg',
      createdAt: 0,
    });
    localStorage.setItem(`khatma.du3aAck.${done.id}`, '1');
    const harness = renderMember({
      data: {
        roster: [amina, maryam],
        khatmas: [first, latest, done, irrelevant, completed],
        assignments: {
          [first.id]: [
            makeAssignment(amina.id, [round(1, [1, 2])]),
            makeAssignment(maryam.id, [round(1, [3, 4])], { 1: 10 }),
          ],
          [latest.id]: [makeAssignment(amina.id)],
          [done.id]: [makeAssignment(amina.id, [round(1, [1])], { 1: 10 })],
        },
      },
    });

    expect(
      screen.getByRole('heading', { name: strings.member.khatmasHeading }),
    ).toBeVisible();
    const firstTitle = seriesTitle(first, toWesternDigits);
    const firstLink = await screen.findByRole('link', {
      name: `${strings.member.openKhatma}: ${firstTitle}`,
    });
    expect(firstLink).toHaveAttribute('href', '#/khatma/first');
    // The redesigned row card folds the percent into the group-progress caption.
    expect(
      within(firstLink).getByText(`${strings.member.groupProgress} 50٪`),
    ).toBeVisible();
    expect(within(firstLink).getByText(/2 صفحات/)).toBeVisible();
    expect(
      within(firstLink).getByRole('img', {
        name: `${strings.admin.seriesImageAlt}: ${firstTitle}`,
      }),
    ).toHaveAttribute('src', '/khatma-images/green-arch.svg');

    const doneTitle = seriesTitle(done, toWesternDigits);
    const doneLink = screen.getByRole('link', {
      name: `${strings.member.openKhatma}: ${doneTitle}`,
    });
    expect(doneLink).toHaveTextContent(strings.member.doneToday);
    expect(within(doneLink).getByRole('img')).toHaveAttribute(
      'src',
      expect.stringContaining('/khatma-images/placeholder.svg'),
    );
    expect(screen.queryByText(seriesTitle(irrelevant, toWesternDigits))).toBeNull();
    // Completed khatmas are separated from active cards in a closed disclosure.
    const previousHeading = screen.getByRole('heading', {
      name: strings.member.previousHeading,
    });
    const previousDisclosure = previousHeading.closest('details')!;
    expect(previousDisclosure).not.toHaveAttribute('open');
    await harness.user.click(previousHeading);
    expect(previousDisclosure).toHaveAttribute('open');
    const completedTitle = seriesTitle(completed, toWesternDigits);
    expect(screen.getByRole('heading', { name: completedTitle })).toBeVisible();
    expect(screen.getByText(`${strings.member.completedOn} 2026-06-30`)).toBeVisible();
    expect(
      screen.getByText(`${strings.member.du3aReciterLabel}: ${maryam.name}`),
    ).toBeVisible();
    expect(
      screen.getByRole('img', {
        name: `${strings.admin.seriesImageAlt}: ${completedTitle}`,
      }),
    ).toHaveAttribute('src', '/khatma-images/green-arch.svg');
    expect(
      screen.queryByRole('link', {
        name: `${strings.member.openKhatma}: ${completedTitle}`,
      }),
    ).toBeNull();

    expect(harness.subscriptions.assignment(first.id).counts().active).toBe(1);
    expect(harness.subscriptions.assignment(latest.id).counts().active).toBe(1);
    expect(harness.subscriptions.assignment(done.id).counts().active).toBe(1);
    expect(harness.subscriptions.assignment(irrelevant.id).counts().active).toBe(0);

    await harness.user.click(firstLink);
    await waitFor(() =>
      expect(document.querySelector('[data-route="khatma"]')).toBeInTheDocument(),
    );
    expect(
      screen.getByRole('heading', { name: seriesTitle(first, toWesternDigits) }),
    ).toBeVisible();
    expect(
      // The hero artwork is decorative (the title carries identity), so it is
      // aria-hidden and only reachable with the hidden option.
      screen.getByRole('img', { name: strings.admin.seriesImageAlt, hidden: true }),
    ).toHaveAttribute('src', '/khatma-images/green-arch.svg');
  });

  it('shows a daily custom-dua Wird and completes it through the Wird writer', async () => {
    const wird = makeWird('morning-wird');
    const completeWirdDay = vi
      .fn<WriteOperations['completeWirdDay']>()
      .mockResolvedValue(undefined);
    const { user } = renderMember({
      data: {
        roster: [amina],
        khatmas: [wird],
        content: { dailyDu3as: ['دعاء اليوم التجريبي'] },
        wirdCompletions: { [wird.id]: [] },
      },
      operations: { ...writeOperations, completeWirdDay },
    });

    const title = seriesTitle(wird, toWesternDigits);
    const link = await screen.findByRole('link', {
      name: `${strings.member.openWird}: ${title}`,
    });
    expect(within(link).getByText(strings.member.wirdBadge)).toBeVisible();
    await user.click(link);
    expect(
      await screen.findByRole('heading', { name: strings.member.wirdTodayHeading }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: strings.member.khatmasHeading }),
    ).toHaveAttribute('href', '#/khatmas');
    // The du'a is reading text: it follows the member's Quran reading size,
    // which a Typography's own font size would override.
    const duaText = screen.getByText(wird.wirdDuaText!);
    expect(duaText).toBeVisible();
    expect(duaText).toHaveClass('quran-text');
    expect(duaText).not.toHaveClass('MuiTypography-root');
    const finish = screen.getByRole('button', { name: strings.member.wirdFinishedToday });
    expect(finish).toHaveStyle({
      color: TOKENS.light.heroInk,
      backgroundImage: TOKENS.light.roundFinishGrad,
      border: `2px solid ${TOKENS.light.gold}`,
    });
    await user.click(finish);

    await waitFor(() => expect(completeWirdDay).toHaveBeenCalledTimes(1));
    expect(completeWirdDay.mock.calls[0]![0]).toMatchObject({
      wirdId: wird.id,
      memberId: amina.id,
      date: localDateIso(),
      contentKind: 'dua',
      pages: [],
    });
    expect(await screen.findByText('دعاء اليوم التجريبي')).toBeVisible();
  });

  it('offers a fresh Wird finish after local midnight in a tab left open', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 9, 18, 23, 59, 50));
    try {
      const wird = makeWird('night-wird');
      const completeWirdDay = vi
        .fn<WriteOperations['completeWirdDay']>()
        .mockResolvedValue(undefined);
      const { user } = renderMember({
        data: {
          roster: [amina],
          khatmas: [wird],
          wirdCompletions: { [wird.id]: [] },
        },
        operations: { ...writeOperations, completeWirdDay },
      });

      await user.click(
        await screen.findByRole('link', {
          name: `${strings.member.openWird}: ${seriesTitle(wird, toWesternDigits)}`,
        }),
      );
      await user.click(
        await screen.findByRole('button', { name: strings.member.wirdFinishedToday }),
      );
      expect(
        await screen.findByText(strings.member.wirdDoneToday, { exact: false }),
      ).toBeVisible();
      expect(completeWirdDay.mock.calls[0]![0]).toMatchObject({ date: '2026-10-18' });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_000);
      });

      expect(
        await screen.findByRole('button', { name: strings.member.wirdFinishedToday }),
      ).toBeVisible();
      expect(
        screen.queryByText(strings.member.wirdDoneToday, { exact: false }),
      ).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('updates card targeting in realtime and reconciles assignment listeners', async () => {
    const first = makeKhatma('first', {
      seriesId: 'shared',
      seriesName: 'أهل القرآن',
      seriesNumber: 1,
      createdAt: 1,
    });
    const latest = makeKhatma('latest', {
      seriesId: 'shared',
      seriesName: 'أهل القرآن',
      seriesNumber: 2,
      createdAt: 2,
    });
    const harness = renderMember({
      data: {
        roster: [amina],
        khatmas: [first, latest],
        assignments: {
          [first.id]: [makeAssignment(amina.id)],
          [latest.id]: [makeAssignment(amina.id)],
        },
      },
    });

    expect(
      await screen.findByRole('link', {
        name: `${strings.member.openKhatma}: ${seriesTitle(latest, toWesternDigits)}`,
      }),
    ).toHaveAttribute('href', '#/khatma/latest');

    harness.subscriptions
      .assignment(first.id)
      .emit([makeAssignment(amina.id, [round(1, [1, 2])])]);
    expect(
      screen.getByRole('link', {
        name: `${strings.member.openKhatma}: ${seriesTitle(first, toWesternDigits)}`,
      }),
    ).toHaveAttribute('href', '#/khatma/first');

    harness.subscriptions.khatmas.emit([latest]);
    expect(harness.subscriptions.assignment(first.id).counts()).toEqual({
      starts: 1,
      stops: 1,
      active: 0,
    });
    expect(harness.subscriptions.assignment(latest.id).counts().active).toBe(1);

    harness.unmount();
    expect(harness.subscriptions.assignment(latest.id).counts()).toEqual({
      starts: 1,
      stops: 1,
      active: 0,
    });
  });

  it('distinguishes loading, a confirmed empty list and listener failures', () => {
    const harness = renderMember({ data: { roster: [amina] } });

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(strings.common.loading);
    expect(status.querySelectorAll('.MuiSkeleton-root')).toHaveLength(8);
    expect(screen.queryByText(strings.member.noKhatmas)).toBeNull();
    harness.subscriptions.khatmas.emit([]);
    expect(screen.getByText(strings.member.noKhatmas)).toBeVisible();
    expect(screen.queryByText(strings.common.loading)).not.toBeInTheDocument();

    harness.subscriptions.khatmas.fail(new Error('offline'));
    expect(screen.getByRole('alert')).toHaveTextContent(strings.member.connectionError);
  });

  it('renders warnings, assignment actions, group progress, history, and live awaiting state', async () => {
    const active = makeKhatma('active', {
      seriesId: 'shared',
      seriesName: 'أهل القرآن',
      seriesNumber: 2,
      memberIds: [amina.id, maryam.id],
      remainingPages: [],
      roundCount: 2,
    });
    const completed = makeKhatma('completed', {
      seriesId: 'shared',
      seriesName: 'أهل القرآن',
      seriesNumber: 1,
      memberIds: [amina.id, maryam.id],
      status: 'completed',
      completedAt: Date.UTC(2026, 5, 30),
      createdAt: Date.UTC(2026, 5, 1),
    });
    const mine = makeAssignment(
      amina.id,
      [round(1, [1, 2]), round(2, [3, 4])],
      { 1: 10 },
      2,
    );
    const other = makeAssignment(maryam.id, [round(2, [5, 6])], { 2: 20 }, 9);
    localStorage.setItem(`khatma.du3aAck.${active.id}`, '1');
    const harness = renderMember({
      route: `/khatma/${active.id}`,
      data: {
        roster: [amina, maryam],
        khatmas: [active, completed],
        assignments: { [active.id]: [mine, other] },
      },
    });

    expect(
      await screen.findByRole('heading', {
        name: seriesTitle(active, toWesternDigits),
      }),
    ).toBeVisible();
    const back = screen.getByRole('link', { name: strings.member.khatmasHeading });
    expect(back).toHaveAttribute('href', '#/khatmas');
    expect(back.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByText(strings.member.greeting, { exact: false })).toBeNull();
    // The hero folds round + start date into one line (mock 2a).
    expect(
      screen.getByText(
        (content) =>
          content.includes(`${strings.member.startedWord} 2026-07-01`) &&
          content.includes(`${strings.member.roundWord} 2`),
      ),
    ).toBeVisible();
    const warning = screen.getByRole('alert');
    expect(warning.textContent).toBe(strings.member.warningNote);
    expect(warning.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(
      screen
        .getByRole('heading', { name: strings.member.todayHeading })
        .querySelector('svg'),
    ).toBeInTheDocument();
    // The paragraph selector skips the my-pages summary chip, which also reads 2.
    expect(screen.getByText('2 صفحات', { selector: 'p' })).toBeVisible();
    expect(screen.getByText('3')).toBeVisible();
    expect(screen.getByText('4')).toBeVisible();
    // Each page tile opens the reader directly on its page.
    expect(
      screen.getByRole('link', { name: `${strings.reader.readPage} 4` }),
    ).toHaveAttribute('href', '#/khatma/active/read/4');
    const read = screen.getByRole('link', { name: strings.reader.readMyPages });
    const finish = screen.getByRole('button', { name: strings.member.finishedToday });
    expect(read).toHaveAttribute('href', '#/khatma/active/read');
    expect(finish).toBeEnabled();
    for (const action of [read, finish])
      expect(action).toHaveClass('MuiButton-sizeLarge', 'MuiButton-fullWidth');
    expect(finish).toHaveStyle({
      color: TOKENS.light.heroInk,
      backgroundImage: TOKENS.light.roundFinishGrad,
      border: `2px solid ${TOKENS.light.gold}`,
    });
    expect(read).toHaveClass('MuiButton-contained', 'MuiButton-colorPrimary');
    expect(read).not.toHaveStyle({ backgroundColor: TOKENS.light.goldSoft });
    expect(screen.getByText(/1 من 2/)).toBeVisible();
    const pendingReaders = screen.getByRole('button', {
      name: `${strings.member.pendingReadersHeading} (${toWesternDigits(1)})`,
    });
    expect(
      screen.queryByRole('list', { name: strings.member.pendingReadersHeading }),
    ).toBeNull();
    await harness.user.click(pendingReaders);
    const pendingReaderGrid = screen.getByRole('list', {
      name: strings.member.pendingReadersHeading,
    });
    expect(within(pendingReaderGrid).getByText('Amina')).toBeVisible();
    expect(
      within(pendingReaderGrid).getByRole('img', { name: 'Amina: A' }),
    ).toBeVisible();
    expect(pendingReaderGrid).toHaveStyle({
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    });
    expect(
      screen.getByRole('heading', { name: strings.member.historyHeading }),
    ).toBeVisible();
    expect(
      screen
        .getByRole('heading', { name: strings.member.groupProgress })
        .querySelector('svg'),
    ).toBeInTheDocument();
    expect(
      screen
        .getByRole('heading', { name: strings.member.historyHeading })
        .querySelector('svg'),
    ).toBeInTheDocument();
    // The redesigned history collapsible starts closed (mock 2a); open it to
    // reveal the split title/date row.
    await harness.user.click(
      screen.getByRole('heading', { name: strings.member.historyHeading }),
    );
    expect(screen.getByText('أهل القرآن 1')).toBeVisible();
    expect(screen.getByText(`${strings.member.completedOn} 2026-06-30`)).toBeVisible();

    harness.subscriptions.assignment(active.id).emit([makeAssignment(amina.id), other]);
    expect(screen.getByText(strings.member.awaitingDistribution)).toBeVisible();
    expect(
      screen.queryByRole('button', { name: strings.member.finishedToday }),
    ).not.toBeInTheDocument();

    await harness.user.click(
      screen.getByRole('link', { name: strings.member.khatmasHeading }),
    );
    expect(
      await screen.findByRole('heading', { name: strings.member.khatmasHeading }),
    ).toBeVisible();
  });

  it('lists only the member own completed pages per round in a closed disclosure', async () => {
    const active = makeKhatma('active', {
      memberIds: [amina.id, maryam.id],
      totalPages: 12,
      remainingPages: [],
      roundCount: 4,
    });
    const recalled: RoundChunk = {
      ...round(2, [3, 4]),
      status: 'released',
      released: true,
    };
    const mine = makeAssignment(
      amina.id,
      [round(1, [1, 2]), recalled, round(3, [5, 6, 8]), round(4, [7])],
      { 1: 10, 3: 30 },
    );
    const other = makeAssignment(maryam.id, [round(1, [9, 10])], { 1: 10 });
    localStorage.setItem(`khatma.du3aAck.${active.id}`, '1');
    const harness = renderMember({
      route: `/khatma/${active.id}`,
      data: {
        roster: [amina, maryam],
        khatmas: [active],
        assignments: { [active.id]: [mine, other] },
      },
    });

    const heading = await screen.findByRole('heading', {
      name: strings.member.myPagesHeading,
    });
    expect(heading.querySelector('svg')).toBeInTheDocument();
    const disclosure = heading.closest('details')!;
    expect(disclosure).not.toHaveAttribute('open');
    // The summary carries the khatma total: rounds 1 and 3 only.
    expect(within(disclosure).getByText('5 صفحات')).toBeInTheDocument();
    await harness.user.click(heading);
    expect(disclosure).toHaveAttribute('open');

    const rows = within(
      within(disclosure).getByRole('list', { name: strings.member.myPagesHeading }),
    ).getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent(`${strings.member.roundWord} 3`);
    expect(rows[0]).toHaveTextContent('5–6، 8');
    expect(rows[1]).toHaveTextContent(`${strings.member.roundWord} 1`);
    expect(rows[1]).toHaveTextContent('1–2');
    expect(disclosure).not.toHaveTextContent('3–4');
    expect(disclosure).not.toHaveTextContent('9–10');

    // An admin clearing round 3's done mark removes it live.
    harness.subscriptions.assignment(active.id).emit([
      makeAssignment(amina.id, [round(1, [1, 2]), recalled, round(3, [5, 6, 8])], {
        1: 10,
      }),
      other,
    ]);
    expect(within(disclosure).getAllByRole('listitem')).toHaveLength(1);
    expect(within(disclosure).getByText('2 صفحات')).toBeInTheDocument();

    harness.subscriptions
      .assignment(active.id)
      .emit([makeAssignment(amina.id, [round(1, [1, 2])]), other]);
    expect(within(disclosure).getByText(strings.member.myPagesEmpty)).toBeVisible();
    expect(within(disclosure).getByText('0 صفحات')).toBeInTheDocument();
  });

  it('shows the paused state without member reading actions', async () => {
    const paused = { ...amina, enabled: false };
    const active = makeKhatma('active');
    renderMember({
      route: `/khatma/${active.id}`,
      data: {
        roster: [paused],
        khatmas: [active],
        assignments: {
          [active.id]: [makeAssignment(amina.id, [round(1, [1, 2])])],
        },
      },
    });

    expect(await screen.findByText(strings.member.pausedNote)).toBeVisible();
    expect(screen.queryByRole('link', { name: strings.reader.readMyPages })).toBeNull();
    expect(
      screen.queryByRole('button', { name: strings.member.finishedToday }),
    ).toBeNull();
    expect(
      screen.getByRole('heading', { name: strings.member.groupProgress }),
    ).toBeVisible();
  });

  it('handles loading, not-found, and assignment subscription errors', () => {
    const loading = renderMember({
      route: '/khatma/missing',
      data: { roster: [amina] },
    });
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(strings.common.loading);
    expect(status.querySelectorAll('.MuiSkeleton-root')).toHaveLength(7);

    loading.subscriptions.khatmas.emit([makeKhatma('other', { memberIds: [maryam.id] })]);
    expect(screen.getByText(strings.member.noKhatmas)).toBeVisible();
    loading.unmount();

    const active = makeKhatma('active');
    const failed = renderMember({
      route: `/khatma/${active.id}`,
      data: { roster: [amina], khatmas: [active] },
    });
    failed.subscriptions.assignment(active.id).fail(new Error('offline'));
    expect(screen.getByRole('alert')).toHaveTextContent(strings.member.connectionError);
  });

  it('disables completion while pending and shows success immediately', async () => {
    const active = makeKhatma('active');
    const overlap = makeKhatma('overlap', {
      seriesId: active.seriesId,
      seriesNumber: 2,
    });
    const pending = deferred<void>();
    const markRoundDone = vi.fn<WriteOperations['markRoundDone']>(() => pending.promise);
    const harness = renderMember({
      route: `/khatma/${active.id}`,
      data: {
        roster: [amina],
        khatmas: [active, overlap],
        assignments: {
          [active.id]: [makeAssignment(amina.id, [round(1, [1, 2])])],
          [overlap.id]: [makeAssignment(amina.id)],
        },
      },
      operations: { ...writeOperations, markRoundDone },
    });
    const finish = await screen.findByRole('button', {
      name: strings.member.finishedToday,
    });

    await harness.user.click(finish);
    expect(finish).toBeDisabled();
    expect(finish).toHaveAttribute('aria-busy', 'true');
    expect(markRoundDone).toHaveBeenCalledWith(
      active.id,
      amina.id,
      1,
      [active.id, overlap.id],
      expect.any(Number),
    );

    await act(async () => pending.resolve());
    expect(
      screen.getByText((content) => content.includes(strings.member.doneToday)),
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: strings.member.finishedToday }),
    ).toBeNull();
  });

  it('distinguishes released chunks from generic completion failures', async () => {
    const active = makeKhatma('active');
    const markRoundDone = vi
      .fn<WriteOperations['markRoundDone']>()
      .mockRejectedValueOnce(new ReleasedChunkError())
      .mockRejectedValueOnce(new Error('offline'));
    const harness = renderMember({
      route: `/khatma/${active.id}`,
      data: {
        roster: [amina],
        khatmas: [active],
        assignments: {
          [active.id]: [makeAssignment(amina.id, [round(1, [1, 2])])],
        },
      },
      operations: { ...writeOperations, markRoundDone },
    });
    const finish = await screen.findByRole('button', {
      name: strings.member.finishedToday,
    });

    await harness.user.click(finish);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      strings.member.releasedNote,
    );
    expect(finish).toBeEnabled();

    await harness.user.click(finish);
    expect(await screen.findByRole('alert')).toHaveTextContent(strings.member.saveError);
    expect(markRoundDone).toHaveBeenCalledTimes(2);
  });
});

function deferred<Value>() {
  let resolve!: (value: Value | PromiseLike<Value>) => void;
  const promise = new Promise<Value>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}
