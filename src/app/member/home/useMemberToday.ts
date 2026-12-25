import { shallowEqual } from 'react-redux';
import {
  selectAssignmentsForKhatma,
  selectKhatmas,
  selectWirdCompletions,
  useAppSelector,
} from '@/app/store';
import { toWesternDigits } from '@/content/quran/symbols';
import {
  currentChunk,
  isRoundDone,
  khatmaProgress,
  latestReadableChunk,
} from '@/domain/progress';
import { activeSeriesGroups, seriesTitle } from '@/domain/series';
import type { Assignment, Khatma, RoundChunk } from '@/domain/types';
import { isKhatma, isWird, wirdCompletedOn } from '@/domain/wird';
import { useLocalDate } from '../useLocalDate';

/** What one series asks of the member right now. */
export type TodayState = 'pending' | 'done' | 'awaiting';

export interface KhatmaTodayItem {
  readonly kind: 'khatma';
  readonly id: string;
  readonly khatma: Khatma;
  readonly title: string;
  readonly state: TodayState;
  /** The chunk the member last received: pending, or finished this round. */
  readonly chunk: RoundChunk | undefined;
  /** Pages still to read; empty unless `state` is `pending`. */
  readonly pendingPages: readonly number[];
  readonly groupPercent: number;
}

export interface WirdTodayItem {
  readonly kind: 'wird';
  readonly id: string;
  readonly khatma: Khatma;
  readonly title: string;
  readonly state: 'pending' | 'done';
  /** The Wird's pages; empty for a custom du'a. */
  readonly pages: readonly number[];
}

export type TodayItem = KhatmaTodayItem | WirdTodayItem;

export interface MemberToday {
  /** Every active series of the member: what waits first, then the rest. */
  readonly items: readonly TodayItem[];
  /** The active khatmas behind `items`, for listener bookkeeping. */
  readonly activeKhatmas: readonly Khatma[];
  readonly pendingPages: number;
  readonly pendingWirds: number;
  /** Something is active, nothing waits, and at least one thing was read. */
  readonly allDone: boolean;
}

const NO_PAGES: readonly number[] = [];
const NO_ASSIGNMENTS: readonly Assignment[] = [];

/**
 * The member's day across every khatma and daily Wird they belong to: one item
 * per active series, the ones still waiting for them first. A paused member
 * has nothing waiting.
 */
export function useMemberToday(memberId: string, paused: boolean): MemberToday {
  const today = useLocalDate();
  const khatmas = useAppSelector(selectKhatmas);
  const activeKhatmas = khatmas.filter(
    (khatma) =>
      isKhatma(khatma) &&
      khatma.status === 'active' &&
      khatma.memberIds.includes(memberId),
  );
  const activeWirds = khatmas.filter(
    (series) =>
      isWird(series) && series.status === 'active' && series.memberIds.includes(memberId),
  );
  const assignments = useAppSelector(
    (state) =>
      activeKhatmas.map((khatma) => selectAssignmentsForKhatma(state, khatma.id)),
    shallowEqual,
  );
  const completions = useAppSelector(
    (state) => activeWirds.map((wird) => selectWirdCompletions(state, wird.id)),
    shallowEqual,
  );
  const assignmentsOf = new Map(
    activeKhatmas.map((khatma, index) => [
      khatma.id,
      assignments[index] ?? NO_ASSIGNMENTS,
    ]),
  );

  const khatmaItems = activeSeriesGroups(activeKhatmas).map((group): KhatmaTodayItem => {
    // A series can hold two open khatmas across a rollover: show the one that
    // still has pages for this member, else the newest.
    const pendingIndex = group.active.findIndex((khatma) => {
      const mine = assignmentsOf
        .get(khatma.id)
        ?.find((assignment) => assignment.memberId === memberId);
      return mine ? currentChunk(mine) !== undefined : false;
    });
    const khatma =
      group.active[pendingIndex >= 0 ? pendingIndex : group.active.length - 1] ??
      group.latest;
    const all = assignmentsOf.get(khatma.id) ?? NO_ASSIGNMENTS;
    const mine = all.find((assignment) => assignment.memberId === memberId);
    const pending = mine ? currentChunk(mine) : undefined;
    const chunk = mine ? latestReadableChunk(mine) : undefined;
    const state: TodayState =
      pending && !paused
        ? 'pending'
        : mine && chunk && isRoundDone(mine, chunk.round)
          ? 'done'
          : 'awaiting';
    return {
      kind: 'khatma',
      id: khatma.id,
      khatma,
      title: seriesTitle(khatma, toWesternDigits),
      state,
      chunk,
      pendingPages: state === 'pending' ? (pending?.pages ?? NO_PAGES) : NO_PAGES,
      groupPercent: khatmaProgress(khatma, all).percent,
    };
  });

  const wirdItems = activeWirds.map((wird, index): WirdTodayItem => {
    const done = wirdCompletedOn(completions[index] ?? [], memberId, today);
    return {
      kind: 'wird',
      id: wird.id,
      khatma: wird,
      title: seriesTitle(wird, toWesternDigits),
      // A paused member cannot complete a Wird, so it never waits for them.
      state: done || paused ? 'done' : 'pending',
      pages: wird.scope.kind === 'dua' ? NO_PAGES : wird.remainingPages,
    };
  });

  const all: TodayItem[] = [...khatmaItems, ...wirdItems];
  const waiting = all.filter((item) => item.state === 'pending');
  const rest = all.filter((item) => item.state !== 'pending');
  const pendingWirds = paused
    ? 0
    : wirdItems.filter((item) => item.state === 'pending').length;

  return {
    items: [...waiting, ...rest],
    activeKhatmas,
    pendingPages: khatmaItems.reduce((sum, item) => sum + item.pendingPages.length, 0),
    pendingWirds,
    allDone:
      !paused &&
      all.length > 0 &&
      waiting.length === 0 &&
      all.some((item) => item.state === 'done'),
  };
}
