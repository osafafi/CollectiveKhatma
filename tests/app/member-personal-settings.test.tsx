import { readFileSync } from 'node:fs';
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MemberIdentityBoundary } from '@/app/member/MemberIdentityBoundary';
import { MemberExperience } from '@/app/member/MemberApp';
import { writeOperations, type WriteOperations } from '@/app/operations';
import { formatPercent } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import * as loader from '@/content/quran/loader';
import type { QuranIndex } from '@/content/quran/types';
import { toWesternDigits } from '@/content/quran/symbols';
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

function makeKhatma(id: string, overrides: Partial<Khatma> = {}): Khatma {
  return {
    id,
    seriesId: `series-${id}`,
    seriesName: `ختمة ${id}`,
    seriesNumber: 1,
    totalPages: 6,
    scope: { kind: 'range', fromPage: 1, toPage: 6 },
    memberIds: [amina.id],
    capacities: { [amina.id]: { pages: 2, surahs: 0, juz: 0 } },
    duaReciterId: amina.id,
    status: 'active',
    remainingPages: [3, 4, 5, 6],
    roundCount: 1,
    createdAt: 1,
    ...overrides,
  };
}

function assignment(
  rounds: RoundChunk[],
  doneByRound: Record<number, number> = {},
): Assignment {
  return { memberId: amina.id, rounds, doneByRound, missedStreak: 0 };
}

function round(roundNumber: number, pages: number[]): RoundChunk {
  return {
    round: roundNumber,
    date: '2026-07-22',
    pages,
    loosePages: [...pages],
    redistributedPages: [],
  };
}

function TestMemberExperience() {
  return (
    <MemberIdentityBoundary>
      <MemberExperience />
    </MemberIdentityBoundary>
  );
}

function renderMember(options: RenderWithAppProvidersOptions = {}) {
  localStorage.setItem('khatma.memberId', amina.id);
  return renderWithAppProviders(<TestMemberExperience />, options);
}

function topReaderInsight(percent: number): string {
  return `${strings.personal.topReadersLead} ${formatPercent(percent)} ${strings.personal.topReadersTail}`;
}

function lifetimePages(count: number): string {
  return strings.personal.lifetimePagesRead.replace('{count}', toWesternDigits(count));
}

describe('member personal and settings routes', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.readingScale;
  });

  it('loads the personal page map only on expansion and describes tapped pages', async () => {
    const index = JSON.parse(
      readFileSync('public/quran/index.json', 'utf8'),
    ) as QuranIndex;
    const load = vi.spyOn(loader, 'getQuranIndex').mockResolvedValue(index);
    const harness = renderMember({
      route: '/personal',
      data: {
        roster: [{ ...amina, completedPages: [1] }],
        khatmas: [makeKhatma('one')],
        assignments: {
          one: [assignment([round(1, [1, 2]), round(2, [1])], { 1: 1, 2: 2 })],
        },
      },
    });
    const copy = strings.personal;
    const card = screen.getByText(copy.coverageTitle).closest('details')!;
    const map = within(card);
    expect(card.open).toBe(false);
    expect(map.getByText('1 / 604')).toBeVisible();
    expect(load).not.toHaveBeenCalled();
    expect(card.querySelector('li')).toBeNull();
    await harness.user.click(card.querySelector('summary')!);
    await map.findByText(copy.coverageJuz.replace('{juz}', '30'));
    expect(map.getAllByRole('listitem')).toHaveLength(30);
    expect(card.querySelectorAll('button[tabindex="-1"]')).toHaveLength(604);
    const first = map.getAllByRole('listitem')[0]!;
    expect(first).toHaveAttribute('tabindex', '0');
    expect(first).toHaveAccessibleName(
      copy.coverageJuzLabel
        .replace('{juz}', copy.coverageJuz.replace('{juz}', '1'))
        .replace('{count}', '1')
        .replace('{total}', '21'),
    );
    function cell(page: string, count: string) {
      return within(first).getByRole('button', {
        name: copy.coveragePage.replace('{page}', page).replace('{count}', count),
      });
    }
    const twice = cell('1', '2');
    expect(twice).toHaveTextContent('2');
    expect(cell('2', '1')).toHaveTextContent('1');
    expect(cell('3', '0')).toBeEmptyDOMElement();
    await harness.user.click(twice);
    expect(map.getByRole('status')).toHaveTextContent(twice.getAttribute('aria-label')!);
    expect(map.getByRole('status')).toHaveTextContent(copy.coverageCurrent);
    await harness.user.click(cell('3', '0'));
    expect(map.getByRole('status')).toHaveTextContent(copy.coverageOutside);
    load.mockRestore();
  });

  it('keeps the roster summary when the coverage map fails to load', async () => {
    const load = vi
      .spyOn(loader, 'getQuranIndex')
      .mockRejectedValue(new Error('offline'));
    const harness = renderMember({
      route: '/personal',
      data: { roster: [{ ...amina, coverageCycles: 2 }] },
    });
    await harness.user.click(screen.getByText(strings.personal.coverageTitle));
    expect(await screen.findByText(strings.personal.coverageError)).toBeVisible();
    expect(
      screen.getByText(strings.personal.coverageSummary.replace('{count}', '0'), {
        exact: false,
      }),
    ).toHaveTextContent(strings.personal.coverageCycles.replace('{count}', '2'));
    load.mockRestore();
  });

  it('renders the empty personal insight and follows live member updates', () => {
    const harness = renderMember({
      route: '/personal',
      data: { roster: [amina] },
    });

    expect(screen.getByRole('heading', { name: strings.personal.heading })).toBeVisible();
    const completion = screen.getByRole('region', {
      name: strings.personal.quranCompletionHeading,
    });
    const pending = screen.getByRole('region', {
      name: strings.personal.pendingAssignmentsHeading,
    });
    const account = screen.getByRole('region', { name: strings.personal.accountHeading });
    expect(pending).toAppearBefore(completion);
    expect(completion).toAppearBefore(account);
    expect(
      within(account).getByRole('button', { name: strings.member.switchPerson }),
    ).toBeVisible();
    expect(
      within(account).getByRole('button', { name: strings.admin.disable }),
    ).toBeVisible();
    expect(
      within(account).getByRole('switch', { name: strings.personal.holdPages }),
    ).toBeEnabled();
    expect(
      within(
        within(completion).getByRole('group', { name: strings.personal.fullKhatmas }),
      ).getByText(toWesternDigits(0)),
    ).toBeVisible();
    expect(within(completion).getByText(lifetimePages(0))).toBeVisible();
    expect(within(completion).getByRole('img', { name: formatPercent(0) })).toBeVisible();
    expect(within(completion).getByText(topReaderInsight(100))).toBeVisible();
    expect(
      within(
        within(completion).getByRole('region', { name: strings.personal.shieldsHeading }),
      ).getByRole('img', {
        name: `${strings.personal.shieldNames.bronze}، ${strings.personal.shieldLocked}`,
      }),
    ).toBeVisible();

    const completedPages = Array.from({ length: 151 }, (_, index) => index + 1);
    harness.subscriptions.roster.emit([
      { ...amina, name: 'Amina updated', completedPages },
      {
        ...amina,
        id: 'leader',
        name: 'Leader',
        completedPages: [...completedPages, 152],
      },
      { ...amina, id: 'tied', name: 'Tied', completedPages },
      { ...amina, id: 'behind', name: 'Behind', completedPages: [] },
    ]);

    expect(screen.getByText('Amina updated')).toBeVisible();
    expect(
      within(completion).getByText(toWesternDigits(151), {
        selector: 'span.MuiTypography-root',
      }),
    ).toBeVisible();
    expect(
      within(completion).getByRole('img', { name: formatPercent(25) }),
    ).toBeVisible();
    expect(within(completion).getByText(topReaderInsight(50))).toBeVisible();
  });

  it('keeps counting full khatmas past the first and shows the shields earned', () => {
    const quran = Array.from({ length: 604 }, (_, index) => index + 1);
    const completed = makeKhatma('completed-full', {
      status: 'completed',
      remainingPages: [],
    });
    renderMember({
      route: '/personal',
      data: {
        roster: [{ ...amina, completedPages: quran }],
        khatmas: [completed],
        assignments: {
          [completed.id]: [
            assignment(
              [
                ...[1, 2, 3, 4, 5].map((roundNumber) => round(roundNumber, quran)),
                round(6, quran.slice(0, 151)),
              ],
              { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 },
            ),
          ],
        },
      },
    });
    const completion = screen.getByRole('region', {
      name: strings.personal.quranCompletionHeading,
    });

    const counter = within(completion).getByRole('group', {
      name: strings.personal.fullKhatmas,
    });
    expect(within(counter).getByText(toWesternDigits(5))).toBeVisible();
    expect(within(counter).getByText(strings.personal.khatmaUnitFew)).toBeVisible();
    expect(
      within(completion).getByRole('img', { name: formatPercent(25) }),
    ).toBeVisible();
    expect(
      within(completion).getByText(
        strings.personal.quranDonutCaption.replace('{count}', toWesternDigits(6)),
      ),
    ).toBeVisible();
    expect(within(completion).getByText(lifetimePages(3_171))).toBeVisible();

    const shields = within(completion).getByRole('region', {
      name: strings.personal.shieldsHeading,
    });
    for (const [tier, state] of [
      ['bronze', strings.personal.shieldEarned],
      ['silver', strings.personal.shieldEarned],
      ['gold', strings.personal.shieldLocked],
    ] as const) {
      expect(
        within(shields).getByRole('img', {
          name: `${strings.personal.shieldNames[tier]}، ${state}`,
        }),
      ).toBeVisible();
    }
    expect(
      within(shields).getByText(
        strings.personal.shieldNext
          .replace('{count}', `${toWesternDigits(5)} ${strings.personal.khatmaUnitFew}`)
          .replace('{shield}', strings.personal.shieldNames.gold),
      ),
    ).toBeVisible();
  });

  it('lets the member enable page holding and clearly explains accumulation', async () => {
    const updatePerson = vi
      .fn<WriteOperations['updatePerson']>()
      .mockResolvedValue(undefined);
    const harness = renderMember({
      route: '/personal',
      data: { roster: [amina] },
      operations: { ...writeOperations, updatePerson },
    });
    const holdSwitch = screen.getByRole('switch', {
      name: strings.personal.holdPages,
    });

    expect(holdSwitch).not.toBeChecked();
    expect(screen.queryByText(strings.personal.holdPagesHint)).toBeNull();
    await harness.user.click(holdSwitch);
    expect(updatePerson).toHaveBeenCalledWith(amina.id, { holdPages: true });

    harness.subscriptions.roster.emit([{ ...amina, holdPages: true }]);
    expect(holdSwitch).toBeChecked();
    expect(screen.getByText(strings.personal.holdPagesHint)).toBeVisible();
  });

  it('derives history metadata and subscribes to completed khatmas only on the personal route', async () => {
    const active = makeKhatma('active');
    const firstCompleted = makeKhatma('completed-first', {
      status: 'completed',
      remainingPages: [],
    });
    const secondCompleted = makeKhatma('completed-second', {
      status: 'completed',
      remainingPages: [],
    });
    const now = new Date();
    const thisMonth = (day: number): number =>
      new Date(now.getFullYear(), now.getMonth(), day, 12).getTime();
    const assignedRound = (day: number, pages: number[]): RoundChunk => ({
      ...round(1, pages),
      date: localDateIso(new Date(thisMonth(day))),
    });
    const harness = renderMember({
      route: '/personal',
      data: {
        roster: [amina],
        khatmas: [active, firstCompleted, secondCompleted],
        assignments: {
          [active.id]: [assignment([assignedRound(4, [1, 2])], { 1: thisMonth(5) })],
          [firstCompleted.id]: [
            assignment([assignedRound(5, [3, 4, 5])], { 1: thisMonth(7) }),
          ],
          [secondCompleted.id]: [
            assignment([assignedRound(7, [6])], { 1: thisMonth(7) }),
          ],
        },
      },
    });
    const completion = screen.getByRole('region', {
      name: strings.personal.quranCompletionHeading,
    });

    expect(
      within(
        within(completion).getByRole('region', {
          name: strings.personal.completedKhatmas,
        }),
      ).getByText(toWesternDigits(2)),
    ).toBeVisible();
    expect(
      within(
        within(completion).getByRole('region', {
          name: strings.personal.pagesThisMonth,
        }),
      ).getByText(toWesternDigits(6)),
    ).toBeVisible();
    // Rounds of days 4, 5 and 7 were finished within the grace, so the
    // undistributed day 6 does not break the streak.
    const streakTile = within(completion).getByRole('region', {
      name: strings.personal.roundStreak,
    });
    expect(within(streakTile).getByText(toWesternDigits(3))).toBeVisible();
    expect(
      within(streakTile).getByText(
        strings.personal.roundStreakSince.replace(
          '{date}',
          new Intl.DateTimeFormat('ar-u-nu-latn', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          }).format(Date.parse(`${localDateIso(new Date(thisMonth(4)))}T00:00:00Z`)),
        ),
      ),
    ).toBeVisible();
    expect(harness.subscriptions.assignment(firstCompleted.id).counts().active).toBe(1);
    expect(harness.subscriptions.assignment(secondCompleted.id).counts().active).toBe(1);

    await harness.user.click(screen.getByRole('link', { name: strings.nav.settings }));
    expect(
      await screen.findByRole('heading', { name: strings.nav.settings }),
    ).toBeVisible();
    expect(harness.subscriptions.assignment(active.id).counts().active).toBe(1);
    expect(harness.subscriptions.assignment(firstCompleted.id).counts().active).toBe(0);
    expect(harness.subscriptions.assignment(secondCompleted.id).counts().active).toBe(0);
  });

  it('lists every pending khatma assignment and opens its reader directly', () => {
    const first = makeKhatma('first', {
      seriesName: 'أهل القرآن',
      imageName: 'green-arch.svg',
      createdAt: 1,
    });
    const second = makeKhatma('second', {
      seriesName: 'رفقة النور',
      seriesNumber: 2,
      createdAt: 2,
    });
    const alreadyDone = makeKhatma('done');
    const completed = makeKhatma('completed', { status: 'completed' });
    const firstAssignment = assignment([round(1, [1, 2])]);
    const harness = renderMember({
      route: '/personal',
      data: {
        roster: [amina],
        khatmas: [first, second, alreadyDone, completed],
        assignments: {
          [first.id]: [firstAssignment],
          [second.id]: [assignment([round(1, [5, 6])])],
          [alreadyDone.id]: [assignment([round(1, [3, 4])], { 1: 10 })],
          [completed.id]: [assignment([round(1, [1, 2])])],
        },
      },
    });

    expect(
      screen.getByRole('heading', {
        name: strings.personal.pendingAssignmentsHeading,
      }),
    ).toBeVisible();

    const firstTitle = `أهل القرآن ${toWesternDigits(1)}`;
    const firstLink = screen.getByRole('link', {
      name: `${strings.reader.readMyPages}: ${firstTitle}`,
    });
    expect(firstLink).toHaveAttribute('href', '#/khatma/first/read');
    expect(within(firstLink).getByRole('img')).toHaveAttribute(
      'src',
      '/khatma-images/green-arch.svg',
    );
    expect(
      within(firstLink).getByText(`${toWesternDigits(2)} ${strings.member.pagesWord}`),
    ).toBeVisible();
    // Each page is its own tile link into the reader, beside — never inside —
    // the card link.
    const firstEntry = firstLink.closest('section')!;
    const firstTiles = within(firstEntry).getByRole('list', {
      name: strings.reader.assignedPages,
    });
    expect(firstLink).not.toContainElement(firstTiles);
    expect(
      within(firstTiles)
        .getAllByRole('link')
        .map((tile) => [tile.textContent, tile.getAttribute('href')]),
    ).toEqual([
      [toWesternDigits(1), '#/khatma/first/read/1'],
      [toWesternDigits(2), '#/khatma/first/read/2'],
    ]);
    expect(
      within(firstTiles).getByRole('link', {
        name: `${strings.reader.readPage} ${toWesternDigits(2)}`,
      }),
    ).toBeVisible();

    const secondTitle = `رفقة النور ${toWesternDigits(2)}`;
    expect(
      screen.getByRole('link', {
        name: `${strings.reader.readMyPages}: ${secondTitle}`,
      }),
    ).toHaveAttribute('href', '#/khatma/second/read');
    expect(screen.queryByText(`ختمة done ${toWesternDigits(1)}`)).toBeNull();
    expect(screen.queryByText(`ختمة completed ${toWesternDigits(1)}`)).toBeNull();

    harness.subscriptions
      .assignment(first.id)
      .emit([{ ...firstAssignment, doneByRound: { 1: 20 } }]);
    expect(
      screen.queryByRole('link', {
        name: `${strings.reader.readMyPages}: ${firstTitle}`,
      }),
    ).toBeNull();
  });

  it('shows held rounds as one accumulated pending assignment', () => {
    const held = makeKhatma('held');
    renderMember({
      route: '/personal',
      data: {
        roster: [{ ...amina, holdPages: true }],
        khatmas: [held],
        assignments: {
          [held.id]: [assignment([round(1, [1, 2]), round(2, [3, 4])])],
        },
      },
    });

    const link = screen.getByRole('link', {
      name: `${strings.reader.readMyPages}: ختمة held ${toWesternDigits(1)}`,
    });
    expect(
      within(link).getByText(`${toWesternDigits(4)} ${strings.member.pagesWord}`),
    ).toBeVisible();
    expect(
      within(screen.getByRole('list', { name: strings.reader.assignedPages }))
        .getAllByRole('link')
        .map((tile) => tile.getAttribute('href')),
    ).toEqual([1, 2, 3, 4].map((page) => `#/khatma/held/read/${page}`));
  });

  it('restores, live-applies, and persists the five-level reading scale', async () => {
    localStorage.setItem('khatma.readingScale', '4');
    const harness = renderMember({
      route: '/settings',
      data: { roster: [amina] },
    });
    await screen.findByRole('heading', { name: strings.nav.settings });
    const disclosure = document.querySelector('details');

    expect(disclosure).not.toBeNull();
    await harness.user.click(disclosure!.querySelector('summary')!);

    const slider = screen.getByRole('slider', { name: strings.settings.fontSize });
    expect(slider).toHaveAttribute('aria-valuenow', '4');
    expect(document.documentElement).toHaveAttribute('data-reading-scale', '4');
    expect(screen.getByText(strings.settings.sample)).toHaveClass('quran-text');

    slider.focus();
    await harness.user.keyboard('{ArrowLeft}');

    expect(slider).toHaveAttribute('aria-valuenow', '5');
    expect(document.documentElement).toHaveAttribute('data-reading-scale', '5');
    expect(localStorage.getItem('khatma.readingScale')).toBe('5');
  });

  it('offers the appearance toggle in Settings and persists the dark choice', async () => {
    const harness = renderMember({ route: '/settings', data: { roster: [amina] } });
    await screen.findByRole('heading', { name: strings.nav.settings });

    const group = screen.getByRole('group', { name: strings.settings.appearanceTitle });
    const lightButton = within(group).getByRole('button', {
      name: strings.settings.themeLight,
    });
    const darkButton = within(group).getByRole('button', {
      name: strings.settings.themeDark,
    });
    expect(lightButton).toHaveAttribute('aria-pressed', 'true');
    expect(darkButton).toHaveAttribute('aria-pressed', 'false');

    await harness.user.click(darkButton);

    expect(darkButton).toHaveAttribute('aria-pressed', 'true');
    expect(lightButton).toHaveAttribute('aria-pressed', 'false');
    expect(localStorage.getItem('khatma.themeMode')).toBe('dark');
  });

  it('lets the selected member save an optional emoji avatar', async () => {
    const updatePerson = vi
      .fn<WriteOperations['updatePerson']>()
      .mockResolvedValue(undefined);
    const harness = renderMember({
      route: '/settings',
      data: { roster: [amina] },
      operations: { ...writeOperations, updatePerson },
    });

    expect(
      await screen.findByLabelText(strings.settings.avatarPreview),
    ).toHaveTextContent('A');
    const field = screen.getByLabelText(strings.settings.avatarLabel);
    await harness.user.type(field, '🌙');
    expect(screen.getByLabelText(strings.settings.avatarPreview)).toHaveTextContent('🌙');
    await harness.user.click(
      screen.getByRole('button', { name: strings.settings.saveAvatar }),
    );

    expect(updatePerson).toHaveBeenCalledWith('person-1', { emoji: '🌙' });
    expect(await screen.findByRole('status')).toHaveTextContent(
      strings.settings.avatarSaved,
    );
  });

  it('validates and submits append-only feedback with member identity metadata', async () => {
    const submitFeedback = vi
      .fn<WriteOperations['submitFeedback']>()
      .mockResolvedValue('feedback-1');
    const harness = renderMember({
      route: '/settings',
      data: { roster: [amina] },
      operations: { ...writeOperations, submitFeedback },
    });

    const disclosure = (await screen.findByText(strings.settings.feedbackTitle)).closest(
      'details',
    );
    expect(disclosure).not.toBeNull();
    await harness.user.click(
      within(disclosure!).getByText(strings.settings.feedbackTitle),
    );

    const field = screen.getByLabelText(strings.settings.feedbackLabel);
    const send = screen.getByRole('button', { name: strings.settings.sendFeedback });
    expect(field).toHaveAttribute('maxlength', '500');
    expect(send).toBeDisabled();

    await harness.user.type(field, '123456789');
    expect(send).toBeDisabled();
    await harness.user.type(field, '0');
    expect(send).toBeEnabled();
    await harness.user.click(send);

    expect(submitFeedback).toHaveBeenCalledWith(amina.id, amina.name, '1234567890');
    expect(await screen.findByRole('status')).toHaveTextContent(
      strings.settings.feedbackSent,
    );
    expect(field).toHaveValue('');
  });

  it('navigates between both routes and preserves the settings disclosure state', async () => {
    const harness = renderMember({
      route: '/settings',
      data: { roster: [amina] },
    });
    await screen.findByRole('heading', { name: strings.nav.settings });
    const disclosure = document.querySelector('details');

    expect(disclosure).not.toBeNull();
    await harness.user.click(disclosure!.querySelector('summary')!);
    expect(disclosure).toHaveAttribute('open');

    await harness.user.click(screen.getByRole('link', { name: strings.nav.personal }));
    expect(screen.getByRole('heading', { name: strings.personal.heading })).toBeVisible();

    await harness.user.click(screen.getByRole('link', { name: strings.nav.settings }));
    expect(
      await screen.findByRole('heading', { name: strings.nav.settings }),
    ).toBeVisible();
    expect(document.querySelector('details')).toHaveAttribute('open');
  });

  it('shows tailored home-screen instructions when no native install prompt exists', async () => {
    const harness = renderMember({
      route: '/settings',
      data: { roster: [amina] },
    });

    await harness.user.click(
      await screen.findByRole('button', {
        name: strings.settings.installInstructionsButton,
      }),
    );

    expect(
      screen.getByRole('dialog', { name: strings.settings.installDialogTitle }),
    ).toBeVisible();
    expect(screen.getByText('هذا المتصفح')).toBeVisible();
  });

  it('invokes the browser install prompt from the Settings button', async () => {
    const harness = renderMember({
      route: '/settings',
      data: { roster: [amina] },
    });
    const prompt = vi.fn().mockResolvedValue({ outcome: 'accepted' });
    const installEvent = new Event('beforeinstallprompt');
    Object.assign(installEvent, { prompt });

    window.dispatchEvent(installEvent);
    await harness.user.click(
      await screen.findByRole('button', { name: strings.settings.installButton }),
    );

    expect(prompt).toHaveBeenCalledOnce();
    expect(
      screen.queryByRole('heading', { name: strings.settings.installTitle }),
    ).toBeNull();
  });
});
