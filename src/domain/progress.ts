/** Pure progress / insight calculations (REQUIREMENTS §6, §8). */

import type { Assignment, Khatma, Person, RoundChunk, WirdCompletion } from './types';
import { isKhatma, parseCalendarDate } from './wird';
import { isChunkCompleted, isChunkReleased } from './chunkStatus';

export { isChunkCompleted, isChunkReleased } from './chunkStatus';

export const QURAN_TOTAL_PAGES = 604;

/**
 * Personal lifetime completion as a whole-number percent of a full Quran.
 * e.g. 151 completed pages -> 25 (%).
 */
export function lifetimePercent(
  completedPageCount: number,
  quranPages: number = QURAN_TOTAL_PAGES,
): number {
  if (quranPages <= 0) return 0;
  return Math.round((completedPageCount / quranPages) * 100);
}

export interface MemberReadingInsights {
  /**
   * Every credited page, repeats included. Never below the roster's unique
   * lifetime set, which still holds pages from khatmas that no longer list the
   * member and so are absent from the visible history.
   */
  lifetimePagesRead: number;
  /** Whole Qurans read: lifetime pages over 604, rounded down. */
  fullKhatmas: number;
  /** Pages read toward the next full khatma (0–603). */
  nextKhatmaPages: number;
  /** Those pages as a whole percent of 604, rounded down so 603 never reads 100%. */
  nextKhatmaPercent: number;
  /** Best-rank percentile among the current roster (ties share the better rank). */
  topReaderPercent: number;
  /** Completed khatmas in which the selected member still appears as a participant. */
  completedKhatmas: number;
  /** Pages completed in the reference time's local calendar month. */
  pagesReadThisMonth: number;
  /** Longest run of consecutive assignment or Wird days that were completed. */
  longestDailyStreak: number;
  /** Accepted daily Wird completions, including custom du'a days. */
  completedWirdDays: number;
}

export interface MemberReadingInsightsInput {
  memberId: string;
  roster: readonly Pick<Person, 'id' | 'completedPages'>[];
  khatmas: readonly Pick<Khatma, 'kind' | 'status' | 'memberIds'>[];
  /** Assignment history from every selected-member khatma, active and completed. */
  assignments: readonly Assignment[];
  /** Daily Wird history for this member, including archived/reassigned Wirds. */
  wirdCompletions?: readonly WirdCompletion[];
  /** Epoch ms used to select "this month"; defaults to the user's current time. */
  referenceTime?: number;
}

const DAY_MS = 24 * 60 * 60 * 1_000;

interface CompletedReadingRecord {
  creditedDay: number;
  completedDay: number | undefined;
  pages: number;
}

function localCalendarDay(timestamp: number | undefined): number | undefined {
  if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) return undefined;
  const date = new Date(timestamp);
  const time = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Number.isFinite(time) ? time / DAY_MS : undefined;
}

function completedReadingRecords(
  memberId: string,
  assignments: readonly Assignment[],
  calendarDay = localCalendarDay,
): CompletedReadingRecord[] {
  const records: CompletedReadingRecord[] = [];
  for (const assignment of assignments) {
    if (assignment.memberId !== memberId) continue;
    for (const chunk of assignment.rounds) {
      if (
        isChunkReleased(chunk) ||
        chunk.status === 'pending' ||
        chunk.pages.length === 0
      ) {
        continue;
      }
      const completedAt = chunk.completedAt ?? assignment.doneByRound?.[chunk.round];
      const completedDay = calendarDay(completedAt);
      if (chunk.status !== 'completed' && completedDay === undefined) continue;
      const assignedDate = parseCalendarDate(chunk.date);
      const creditedDay =
        assignedDate === undefined ? completedDay : assignedDate / DAY_MS;
      if (creditedDay === undefined) continue;
      records.push({ creditedDay, completedDay, pages: chunk.pages.length });
    }
  }
  return records;
}

function wirdReadingRecords(
  memberId: string,
  completions: readonly WirdCompletion[],
): CompletedReadingRecord[] {
  return completions.flatMap((completion) => {
    if (completion.memberId !== memberId) return [];
    const recordedDate = parseCalendarDate(completion.date);
    const day =
      recordedDate === undefined
        ? localCalendarDay(completion.completedAt)
        : recordedDate / DAY_MS;
    return day === undefined
      ? []
      : [{ creditedDay: day, completedDay: day, pages: completion.pages.length }];
  });
}

function longestStreak(readingDays: ReadonlySet<number>): number {
  let longest = 0;
  let current = 0;
  let previousDay: number | undefined;
  for (const day of [...readingDays].sort((a, b) => a - b)) {
    current = previousDay !== undefined && day === previousDay + 1 ? current + 1 : 1;
    longest = Math.max(longest, current);
    previousDay = day;
  }
  return longest;
}

/** Exact completed khatma page counts by credited day, including repeated pages. */
export function creditedKhatmaPages(
  memberId: string,
  assignments: readonly Assignment[],
): Record<string, number> {
  const days: Record<string, number> = {};
  const utcDay = (timestamp: number | undefined) =>
    typeof timestamp === 'number' && Number.isFinite(new Date(timestamp).getTime())
      ? Math.floor(timestamp / DAY_MS)
      : undefined;
  for (const { creditedDay, pages } of completedReadingRecords(
    memberId,
    assignments,
    utcDay,
  )) {
    days[creditedDay] = (days[creditedDay] ?? 0) + pages;
  }
  return days;
}

/**
 * Personal-page metadata derived entirely from the existing roster, khatma,
 * round-history, and done-timestamp fields. No persisted counters are needed.
 */
export function memberReadingInsights({
  memberId,
  roster,
  khatmas,
  assignments,
  wirdCompletions = [],
  referenceTime = Date.now(),
}: MemberReadingInsightsInput): MemberReadingInsights {
  const member = roster.find((person) => person.id === memberId);
  const completedPageCount = member?.completedPages.length ?? 0;
  const readersAhead = member
    ? roster.filter(
        (person) => person.completedPages.length > member.completedPages.length,
      ).length
    : 0;
  const topReaderPercent = member
    ? Math.ceil(((readersAhead + 1) / roster.length) * 100)
    : 0;
  const referenceDate = new Date(referenceTime);
  const referenceYear = referenceDate.getFullYear();
  const referenceMonth = referenceDate.getMonth();
  const monthStart = Date.UTC(referenceYear, referenceMonth, 1) / DAY_MS;
  const nextMonthStart = Date.UTC(referenceYear, referenceMonth + 1, 1) / DAY_MS;
  const readingDays = new Set<number>();
  let pagesReadThisMonth = 0;
  let historyPages = 0;

  const records = [
    ...completedReadingRecords(memberId, assignments),
    ...wirdReadingRecords(memberId, wirdCompletions),
  ];
  for (const record of records) {
    const { completedDay } = record;
    if (
      completedDay !== undefined &&
      completedDay >= monthStart &&
      completedDay < nextMonthStart
    ) {
      pagesReadThisMonth += record.pages;
    }
    historyPages += record.pages;
    readingDays.add(record.creditedDay);
  }
  const longestDailyStreak = longestStreak(readingDays);
  const lifetimePagesRead = Math.max(historyPages, completedPageCount);
  const nextKhatmaPages = lifetimePagesRead % QURAN_TOTAL_PAGES;

  return {
    lifetimePagesRead,
    fullKhatmas: Math.floor(lifetimePagesRead / QURAN_TOTAL_PAGES),
    nextKhatmaPages,
    nextKhatmaPercent: Math.floor((nextKhatmaPages / QURAN_TOTAL_PAGES) * 100),
    topReaderPercent,
    completedKhatmas: khatmas.filter(
      (khatma) =>
        isKhatma(khatma) &&
        khatma.status === 'completed' &&
        khatma.memberIds.includes(memberId),
    ).length,
    pagesReadThisMonth,
    longestDailyStreak,
    completedWirdDays: wirdCompletions.filter(
      (completion) => completion.memberId === memberId,
    ).length,
  };
}

export type KhatmaShieldTier = 'bronze' | 'silver' | 'gold';

/** Personal achievement shields, lowest first, keyed by full khatmas needed. */
export const KHATMA_SHIELDS: readonly { tier: KhatmaShieldTier; khatmas: number }[] = [
  { tier: 'bronze', khatmas: 1 },
  { tier: 'silver', khatmas: 5 },
  { tier: 'gold', khatmas: 10 },
];

export interface KhatmaShieldProgress {
  /** Highest shield earned, if any. */
  current?: KhatmaShieldTier;
  /** Next shield and the whole khatmas still to finish; absent once gold is earned. */
  next?: { tier: KhatmaShieldTier; remainingKhatmas: number };
  /**
   * Fill (0–1) of each step between neighbouring shields, lowest step first.
   * Partial khatmas count, so the path moves with every page read.
   */
  steps: number[];
}

/** Shield standing from lifetime pages read (see {@link MemberReadingInsights}). */
export function khatmaShieldProgress(lifetimePagesRead: number): KhatmaShieldProgress {
  const khatmasRead = Math.max(0, lifetimePagesRead) / QURAN_TOTAL_PAGES;
  const fullKhatmas = Math.floor(khatmasRead);
  const earned = KHATMA_SHIELDS.filter((shield) => fullKhatmas >= shield.khatmas);
  const upcoming = KHATMA_SHIELDS.find((shield) => fullKhatmas < shield.khatmas);
  return {
    current: earned[earned.length - 1]?.tier,
    next: upcoming
      ? { tier: upcoming.tier, remainingKhatmas: upcoming.khatmas - fullKhatmas }
      : undefined,
    steps: KHATMA_SHIELDS.slice(1).map((shield, index) => {
      const from = KHATMA_SHIELDS[index]!.khatmas;
      return Math.min(1, Math.max(0, (khatmasRead - from) / (shield.khatmas - from)));
    }),
  };
}

export const RELIABILITY_STREAK_TARGET_DAYS = 30;
export const RELIABILITY_PAGES_PER_DAY_TARGET = 10;

export interface MemberReliabilityScore {
  /** Weighted 0–10 grade, rounded to one decimal. */
  grade: number;
  longestDailyStreak: number;
  averageCompletedPagesPerReadingDay: number;
}

function reliabilityGrade(streak: number, averagePages: number): number {
  const weighted =
    0.7 * Math.min(streak / RELIABILITY_STREAK_TARGET_DAYS, 1) +
    0.3 * Math.min(averagePages / RELIABILITY_PAGES_PER_DAY_TARGET, 1);
  return Math.round(weighted * 100) / 10;
}

export function khatmaReliabilityGrade(
  dailyPages: Readonly<Record<string, number>>,
): number {
  const days = Object.entries(dailyPages);
  const streak = longestStreak(new Set(days.map(([day]) => Number(day))));
  const pages = days.reduce((total, [, count]) => total + count, 0);
  return reliabilityGrade(streak, days.length === 0 ? 0 : pages / days.length);
}

/**
 * Admin reliability grade from delivered reading history: 70% longest daily
 * streak (full credit at 30 days) and 30% average completed pages per reading
 * day (full credit at 10 pages/day). Callers can supply daily Wird history in
 * addition to assignments. Pending and released pages never earn credit.
 */
export function memberReliabilityScores(
  roster: readonly Pick<Person, 'id'>[],
  assignments: readonly Assignment[],
  wirdCompletions: readonly WirdCompletion[] = [],
): Record<string, MemberReliabilityScore> {
  return Object.fromEntries(
    roster.map((person) => {
      const records = [
        ...completedReadingRecords(person.id, assignments),
        ...wirdReadingRecords(person.id, wirdCompletions),
      ];
      const readingDays = new Set(records.map((record) => record.creditedDay));
      const streak = longestStreak(readingDays);
      const averagePages =
        readingDays.size === 0
          ? 0
          : records.reduce((total, record) => total + record.pages, 0) / readingDays.size;
      return [
        person.id,
        {
          grade: reliabilityGrade(streak, averagePages),
          longestDailyStreak: streak,
          averageCompletedPagesPerReadingDay: Math.round(averagePages * 10) / 10,
        },
      ];
    }),
  );
}

/** A khatma's group completion as a whole-number percent of its total pages. */
export function khatmaPercent(donePages: number, totalPages: number): number {
  if (totalPages <= 0) return 0;
  return Math.round((donePages / totalPages) * 100);
}

// -----------------------------------------------------------------------------
// Assignment-derived progress. Pure over `Assignment` docs (round chunks +
// done marks), so both apps share one source of truth for "who's done".
// -----------------------------------------------------------------------------

/** True if the member has marked round `round` done. */
export function isRoundDone(a: Assignment, round: number): boolean {
  return a.rounds.some((chunk) => chunk.round === round && isChunkCompleted(a, chunk));
}

/** Latest chunk recorded for a round (redistribution can replace it in-place). */
export function latestChunkForRound(
  assignment: Assignment,
  round: number,
): RoundChunk | undefined {
  for (let i = assignment.rounds.length - 1; i >= 0; i--) {
    const chunk = assignment.rounds[i];
    if (chunk?.round === round) return chunk;
  }
  return undefined;
}

/** Every unread, unreleased chunk, oldest first. Holding members may have several. */
export function pendingChunks(a: Assignment): RoundChunk[] {
  return a.rounds.filter(
    (chunk) =>
      chunk.pages.length > 0 && !isChunkReleased(chunk) && !isChunkCompleted(a, chunk),
  );
}

/**
 * The member's current pages to read. Several held rounds are represented as
 * one synthetic chunk whose round/date come from the newest pending round.
 */
export function currentChunk(a: Assignment): RoundChunk | undefined {
  const pending = pendingChunks(a);
  const latest = pending[pending.length - 1];
  if (!latest || pending.length === 1) return latest;

  const sortedUnique = (pages: readonly number[]): number[] =>
    [...new Set(pages)].sort((left, right) => left - right);
  return {
    ...latest,
    pages: sortedUnique(pending.flatMap((chunk) => chunk.pages)),
    loosePages: sortedUnique(pending.flatMap((chunk) => chunk.loosePages)),
    redistributedPages: sortedUnique(
      pending.flatMap((chunk) => chunk.redistributedPages),
    ),
  };
}

/** True while the member has a chunk they haven't read yet. */
export function hasPendingChunk(a: Assignment): boolean {
  return currentChunk(a) !== undefined;
}

/**
 * The member's last readable chunk — pending OR already done (skipping released
 * ones). What the assigned reader opens on, so a member can revisit the pages
 * they just finished.
 */
export function latestReadableChunk(a: Assignment): RoundChunk | undefined {
  const pending = currentChunk(a);
  if (pending) return pending;
  for (let i = a.rounds.length - 1; i >= 0; i--) {
    const chunk = a.rounds[i];
    if (chunk && chunk.pages.length > 0 && !isChunkReleased(chunk)) return chunk;
  }
  return undefined;
}

/** Pages the member actually completed (chunks whose round is marked done). */
export function donePageCount(a: Assignment): number {
  return a.rounds.reduce(
    (sum, chunk) => (isChunkCompleted(a, chunk) ? sum + chunk.pages.length : sum),
    0,
  );
}

export interface KhatmaProgress {
  donePages: number;
  totalPages: number;
  percent: number;
  /** Every page read: pool drained and no chunk pending — surfaces the du3a screen (REQUIREMENTS §7). */
  complete: boolean;
}

/** Group progress across every member's assignment in a khatma (REQUIREMENTS §6). */
export function khatmaProgress(
  khatma: Pick<Khatma, 'totalPages' | 'remainingPages'>,
  assignments: readonly Assignment[],
): KhatmaProgress {
  const donePages = assignments.reduce((sum, a) => sum + donePageCount(a), 0);
  const { totalPages } = khatma;
  return {
    donePages,
    totalPages,
    percent: khatmaPercent(donePages, totalPages),
    complete:
      totalPages > 0 &&
      khatma.remainingPages.length === 0 &&
      !assignments.some(hasPendingChunk),
  };
}

/**
 * Member ids who still have a pending chunk this round — the admin's
 * always-visible pending-readers list (REQUIREMENTS §8).
 */
export function pendingReaders(assignments: readonly Assignment[]): string[] {
  return assignments.filter(hasPendingChunk).map((a) => a.memberId);
}

export interface CompletedReadingEntry {
  memberId: string;
  round: number;
  pages: readonly number[];
  /** Epoch ms of the done mark; absent only on legacy data without a timestamp. */
  completedAt?: number;
}

/**
 * A khatma's reading log: one entry per completed chunk, newest first. Built
 * from live completion state, so a chunk released back to the pool or a done
 * mark the admin cleared never appears. Empty (pool-drained) chunks are skipped.
 */
export function completedReadingLog(
  assignments: readonly Assignment[],
): CompletedReadingEntry[] {
  const entries: CompletedReadingEntry[] = [];
  for (const assignment of assignments) {
    for (const chunk of assignment.rounds) {
      if (chunk.pages.length === 0 || !isChunkCompleted(assignment, chunk)) continue;
      const completedAt = chunk.completedAt ?? assignment.doneByRound?.[chunk.round];
      entries.push({
        memberId: assignment.memberId,
        round: chunk.round,
        pages: chunk.pages,
        ...(completedAt !== undefined && Number.isFinite(completedAt)
          ? { completedAt }
          : {}),
      });
    }
  }
  return entries.sort(
    (a, b) =>
      (b.completedAt ?? 0) - (a.completedAt ?? 0) ||
      b.round - a.round ||
      a.memberId.localeCompare(b.memberId),
  );
}

export interface RoundReaderRecord {
  memberId: string;
  round: number;
  pages: readonly number[];
}

export interface RoundReaderRecords {
  completed: RoundReaderRecord[];
  pending: RoundReaderRecord[];
}

/**
 * Admin reading status: classify every member by their latest readable chunk,
 * regardless of its round. This keeps a lagging reader visible after they
 * finish an older assignment without also listing their earlier completed
 * history. Released chunks returned to the pool are excluded from both lists.
 */
export function roundReaderRecords(
  assignments: readonly Assignment[],
): RoundReaderRecords {
  const records: RoundReaderRecords = { completed: [], pending: [] };
  for (const assignment of assignments) {
    const chunk = latestReadableChunk(assignment);
    if (!chunk) continue;
    const record: RoundReaderRecord = {
      memberId: assignment.memberId,
      round: chunk.round,
      pages: chunk.pages,
    };
    if (isChunkCompleted(assignment, chunk)) records.completed.push(record);
    else records.pending.push(record);
  }
  const newestRoundFirst = (a: RoundReaderRecord, b: RoundReaderRecord): number =>
    b.round - a.round;
  records.completed.sort(newestRoundFirst);
  records.pending.sort(newestRoundFirst);
  return records;
}
