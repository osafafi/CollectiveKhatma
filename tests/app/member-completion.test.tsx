import { act, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { MemberIdentityBoundary } from '@/app/member/MemberIdentityBoundary';
import { MemberExperience } from '@/app/member/MemberApp';
import { DEFAULT_DU3A_TEXT, strings } from '@/content/strings.ar';
import type { Assignment, Khatma, Person } from '@/domain/types';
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

const completedAssignment: Assignment = {
  memberId: amina.id,
  rounds: [
    {
      round: 1,
      date: '2026-07-14',
      pages: [1, 2],
      loosePages: [1, 2],
      redistributedPages: [],
    },
  ],
  doneByRound: { 1: Date.UTC(2026, 6, 14) },
  missedStreak: 0,
};

function completedKhatma(overrides: Partial<Khatma> = {}): Khatma {
  return {
    id: 'khatma-1',
    seriesId: 'series-1',
    seriesName: 'Series',
    seriesNumber: 1,
    totalPages: 2,
    scope: { kind: 'range', fromPage: 1, toPage: 2 },
    memberIds: [amina.id, maryam.id],
    capacities: {
      [amina.id]: { pages: 2, surahs: 0, juz: 0 },
      [maryam.id]: { pages: 2, surahs: 0, juz: 0 },
    },
    duaReciterId: amina.id,
    status: 'active',
    remainingPages: [],
    roundCount: 1,
    createdAt: 2,
    ...overrides,
  };
}

const DAY_MS = 24 * 60 * 60 * 1_000;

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

describe('member completion/du3a interrupt', () => {
  beforeEach(() => localStorage.clear());

  it('interrupts any route with live du3a content and restores it after acknowledgement', async () => {
    const khatma = completedKhatma({ duaReciterId: amina.id });
    const harness = renderMember({
      route: '/settings',
      data: {
        roster: [amina, maryam],
        content: { du3aText: 'دعاء منشور للاختبار' },
        khatmas: [khatma],
        assignments: { [khatma.id]: [completedAssignment] },
      },
    });

    expect(
      screen.getByRole('heading', { name: strings.member.khatmaComplete }),
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: strings.member.du3aHeading }),
    ).toBeVisible();
    expect(screen.getByText('دعاء منشور للاختبار')).toHaveClass('quran-text');
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: strings.nav.settings }),
    ).not.toBeInTheDocument();
    expect(harness.subscriptions.assignment(khatma.id).counts().active).toBe(1);

    harness.subscriptions.content.emit({ du3aText: 'دعاء محدّث' });
    expect(screen.getByText('دعاء محدّث')).toHaveClass('quran-text');

    await harness.user.click(screen.getByRole('button', { name: strings.common.done }));

    expect(localStorage.getItem(`khatma.du3aAck.${khatma.id}`)).toBe('1');
    expect(window.location.hash).toBe('#/settings');
    expect(
      await screen.findByRole('heading', { name: strings.nav.settings }),
    ).toBeVisible();
    expect(
      screen.getByRole('navigation', { name: strings.common.appName }),
    ).toBeVisible();
  });

  it('uses the default du3a for the designated reciter when no live content is set', () => {
    const khatma = completedKhatma();
    renderMember({
      route: '/personal',
      data: {
        roster: [amina],
        khatmas: [khatma],
        assignments: { [khatma.id]: [completedAssignment] },
      },
    });

    expect(screen.getByText(DEFAULT_DU3A_TEXT)).toHaveClass('quran-text');
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it.each([maryam.id, ''])(
    'does not interrupt another member or an unset reciter (%s)',
    (duaReciterId) => {
      const khatma = completedKhatma({ duaReciterId });
      renderMember({
        route: '/khatmas',
        data: {
          roster: [amina, maryam],
          content: { du3aText: 'لا ينبغي عرض هذا النص' },
          khatmas: [khatma],
          assignments: { [khatma.id]: [completedAssignment] },
        },
      });

      expect(
        screen.queryByRole('heading', { name: strings.member.khatmaComplete }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: strings.member.du3aHeading }),
      ).not.toBeInTheDocument();
      expect(screen.queryByText('لا ينبغي عرض هذا النص')).not.toBeInTheDocument();
      expect(screen.getByRole('navigation')).toBeVisible();
    },
  );

  it('presents multiple unacknowledged completions one at a time', async () => {
    const first = completedKhatma({ id: 'khatma-first', duaReciterId: amina.id });
    const second = completedKhatma({ id: 'khatma-second', duaReciterId: amina.id });
    const harness = renderMember({
      route: '/khatmas',
      data: {
        roster: [amina, maryam],
        content: { du3aText: 'دعاء الختمة الأولى' },
        khatmas: [first, second],
        assignments: {
          [first.id]: [completedAssignment],
          [second.id]: [completedAssignment],
        },
      },
    });

    expect(screen.getByText('دعاء الختمة الأولى')).toBeVisible();
    await harness.user.click(screen.getByRole('button', { name: strings.common.done }));

    expect(localStorage.getItem(`khatma.du3aAck.${first.id}`)).toBe('1');
    expect(screen.getByText('دعاء الختمة الأولى')).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

    await harness.user.click(screen.getByRole('button', { name: strings.common.done }));

    expect(localStorage.getItem(`khatma.du3aAck.${second.id}`)).toBe('1');
    expect(
      screen.getByRole('navigation', { name: strings.common.appName }),
    ).toBeVisible();
  });

  it('only interrupts for a fully read khatma belonging to this member', () => {
    const acknowledged = completedKhatma({ id: 'acked' });
    const undated = completedKhatma({ id: 'undated', status: 'completed' });
    const longAgo = completedKhatma({
      id: 'long-ago',
      status: 'completed',
      completedAt: Date.now() - 8 * DAY_MS,
    });
    const abandoned = completedKhatma({
      id: 'abandoned',
      status: 'completed',
      completedAt: Date.now() - DAY_MS,
      remainingPages: [2],
    });
    const outsider = completedKhatma({ id: 'outsider', memberIds: [maryam.id] });
    const incomplete = completedKhatma({ id: 'incomplete', remainingPages: [2] });
    localStorage.setItem(`khatma.du3aAck.${acknowledged.id}`, '1');

    renderMember({
      route: '/personal',
      data: {
        roster: [amina, maryam],
        khatmas: [acknowledged, undated, longAgo, abandoned, outsider, incomplete],
        assignments: {
          [acknowledged.id]: [completedAssignment],
          [incomplete.id]: [completedAssignment],
        },
      },
    });

    expect(screen.getByRole('heading', { name: strings.personal.heading })).toBeVisible();
    expect(
      screen.getByRole('navigation', { name: strings.common.appName }),
    ).toBeVisible();
    expect(
      screen.queryByRole('heading', { name: strings.member.khatmaComplete }),
    ).not.toBeInTheDocument();
  });

  it('still asks the reciter after the next distribution closed the khatma', async () => {
    // The usual case on live data: another member reads last, the admin
    // distributes minutes later, and only then does the reciter open the app.
    const closed = completedKhatma({
      seriesName: 'ختمات القرآن',
      seriesNumber: 381,
      status: 'completed',
      completedAt: Date.now() - 2 * DAY_MS,
    });
    const harness = renderMember({
      route: '/khatmas',
      data: {
        roster: [amina, maryam],
        content: { du3aText: 'دعاء بعد إغلاق الختمة' },
        khatmas: [closed],
      },
    });

    expect(
      screen.getByRole('heading', { name: strings.member.khatmaComplete }),
    ).toBeVisible();
    expect(screen.getByText('ختمات القرآن 381')).toBeVisible();
    expect(screen.getByText('دعاء بعد إغلاق الختمة')).toBeVisible();
    // A closed khatma has no assignment listener; its status is the proof.
    expect(harness.subscriptions.assignment(closed.id).counts().starts).toBe(0);

    await harness.user.click(screen.getByRole('button', { name: strings.common.done }));

    expect(localStorage.getItem(`khatma.du3aAck.${closed.id}`)).toBe('1');
    expect(
      screen.getByRole('navigation', { name: strings.common.appName }),
    ).toBeVisible();
  });

  it('says what the group read and frames the du3a for its reciter', () => {
    const figure = (label: string) =>
      screen.getByText(label, { selector: 'dt' }).nextElementSibling;
    const closedAt = Date.now() - DAY_MS;
    const closed = completedKhatma({
      status: 'completed',
      totalPages: 604,
      roundCount: 9,
      // Closed a little over eight days after it opened: nine days of reading.
      createdAt: closedAt - 8.2 * DAY_MS,
      completedAt: closedAt,
    });
    const view = renderMember({
      route: '/khatmas',
      data: {
        roster: [amina, maryam],
        content: { du3aText: 'دعاء الختم' },
        khatmas: [closed],
      },
    });

    expect(figure(strings.member.completionPages)).toHaveTextContent(/^604$/);
    expect(figure(strings.member.completionReaders)).toHaveTextContent(/^2$/);
    expect(figure(strings.member.completionDays)).toHaveTextContent(/^9$/);
    expect(screen.queryByText(strings.member.completionRounds)).not.toBeInTheDocument();
    const dua = screen.getByRole('region', { name: strings.member.du3aHeading });
    expect(within(dua).getByText('دعاء الختم')).toHaveClass('quran-text');
    expect(within(dua).getByText(strings.member.completionReciterNote)).toBeVisible();
    view.unmount();

    // Fully read but not closed yet: it has no length, so it counts rounds.
    localStorage.clear();
    renderMember({
      route: '/khatmas',
      data: {
        roster: [amina, maryam],
        khatmas: [completedKhatma({ roundCount: 4 })],
        assignments: { 'khatma-1': [completedAssignment] },
      },
    });
    expect(figure(strings.member.completionRounds)).toHaveTextContent(/^4$/);
    expect(screen.queryByText(strings.member.completionDays)).not.toBeInTheDocument();
  });

  it('keeps the du3a on screen when the khatma closes while it is being read', () => {
    const khatma = completedKhatma();
    const harness = renderMember({
      route: '/khatmas',
      data: {
        roster: [amina, maryam],
        khatmas: [khatma],
        assignments: { [khatma.id]: [completedAssignment] },
      },
    });
    expect(
      screen.getByRole('heading', { name: strings.member.khatmaComplete }),
    ).toBeVisible();

    act(() => {
      harness.subscriptions.khatmas.emit([
        { ...khatma, status: 'completed', completedAt: Date.now() },
      ]);
    });

    expect(
      screen.getByRole('heading', { name: strings.member.khatmaComplete }),
    ).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('waits for the assignments to arrive before judging a drained khatma', () => {
    // A drained pool with no assignment snapshot yet has no pending chunk to
    // show. Treating that as complete flashed the screen during the last
    // round, and an early «تم» hid the real completion for good.
    const khatma = completedKhatma();
    const pendingAssignment: Assignment = { ...completedAssignment, doneByRound: {} };
    const harness = renderMember({
      route: '/khatmas',
      data: { roster: [amina, maryam], khatmas: [khatma] },
    });

    const heading = () =>
      screen.queryByRole('heading', { name: strings.member.khatmaComplete });
    expect(heading()).not.toBeInTheDocument();

    act(() => harness.subscriptions.assignment(khatma.id).emit([]));
    expect(heading()).not.toBeInTheDocument();

    act(() => harness.subscriptions.assignment(khatma.id).emit([pendingAssignment]));
    expect(heading()).not.toBeInTheDocument();
    expect(localStorage.getItem(`khatma.du3aAck.${khatma.id}`)).toBeNull();

    act(() => harness.subscriptions.assignment(khatma.id).emit([completedAssignment]));
    expect(heading()).toBeVisible();
  });
});
