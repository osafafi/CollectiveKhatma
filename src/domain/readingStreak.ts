/**
 * Round streak and reliability grade (REQUIREMENTS §8).
 *
 * A streak counts the khatma rounds a member finished without falling behind.
 * It follows rounds, not the calendar: a day with no distribution, a round
 * distributed after midnight, or two rounds stamped with one date never breaks
 * it. It breaks only when the member falls behind on pages they were given:
 *  - a round finished more than {@link ROUND_STREAK_GRACE_DAYS} days after its
 *    assigned date;
 *  - a round still unread more than that many days after its assigned date
 *    (judged only when a reference day is supplied);
 *  - a round whose unread pages were taken back (released), unless the same
 *    assignment received a replacement round later on that same date.
 * Rounds without pages (pool drained, pages recalled by redistribution) are
 * neutral. Days a member received nothing (pages held within the grace, a
 * pause, an admin skip) add nothing and break nothing.
 */

import { isChunkCompleted, isChunkReleased } from './chunkStatus';
import type { Assignment, RoundChunk } from './types';
import { parseCalendarDate } from './wird';

/** Days a member may hold a round's pages before the streak breaks. */
export const ROUND_STREAK_GRACE_DAYS = 3;
/** Rounds in a row that earn the grade's full streak credit. */
export const RELIABILITY_STREAK_TARGET_ROUNDS = 30;
/** Average completed pages per reading day that earn full page credit. */
export const RELIABILITY_PAGES_PER_DAY_TARGET = 10;

const DAY_MS = 24 * 60 * 60 * 1_000;

/** Epoch day number (UTC-midnight based) for a finish timestamp. */
export type CalendarDay = (timestamp: number | undefined) => number | undefined;

/** The viewer's local calendar day, expressed on the shared epoch-day scale. */
export const localCalendarDay: CalendarDay = (timestamp) => {
  if (typeof timestamp !== 'number' || !Number.isFinite(timestamp)) return undefined;
  const date = new Date(timestamp);
  const time = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Number.isFinite(time) ? time / DAY_MS : undefined;
};

/** Device-independent UTC day, for values persisted by any writer. */
export const utcCalendarDay: CalendarDay = (timestamp) =>
  typeof timestamp === 'number' && Number.isFinite(new Date(timestamp).getTime())
    ? Math.floor(timestamp / DAY_MS)
    : undefined;

function dateDay(date: string): number | undefined {
  const parsed = parseCalendarDate(date);
  return parsed === undefined ? undefined : parsed / DAY_MS;
}

function isoDate(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** Every round of one assigned date. */
export interface RoundStreakDay {
  /** Rounds finished within the grace period. */
  kept: number;
  /** Any round of this date broke the streak; its other rounds then do not count. */
  broken: boolean;
  /** Completed pages, late rounds included (the grade's page average). */
  pages: number;
}

/** Epoch day of the assigned date -> that date's rounds. */
export type RoundLedger = Map<number, RoundStreakDay>;

export interface RoundLedgerOptions {
  /** Turns a finish timestamp into a day. Defaults to the local calendar. */
  calendarDay?: CalendarDay;
  /** Today's epoch day. Unread rounds older than the grace then break the streak. */
  today?: number;
}

function ledgerDay(ledger: RoundLedger, day: number): RoundStreakDay {
  const existing = ledger.get(day);
  if (existing) return existing;
  const created = { kept: 0, broken: false, pages: 0 };
  ledger.set(day, created);
  return created;
}

/** A release the admin immediately replaced with another round on the same date. */
function replacedSameDay(assignment: Assignment, index: number, chunk: RoundChunk) {
  return assignment.rounds.some(
    (other, otherIndex) =>
      otherIndex > index &&
      other.date === chunk.date &&
      other.pages.length > 0 &&
      !isChunkReleased(other),
  );
}

/** Classify every round a member was given, grouped by assigned date. */
export function roundLedger(
  memberId: string,
  assignments: readonly Assignment[],
  { calendarDay = localCalendarDay, today }: RoundLedgerOptions = {},
): RoundLedger {
  const ledger: RoundLedger = new Map();
  for (const assignment of assignments) {
    if (assignment.memberId !== memberId) continue;
    assignment.rounds.forEach((chunk, index) => {
      if (chunk.pages.length === 0) return;
      const assignedDay = dateDay(chunk.date);
      if (isChunkReleased(chunk)) {
        if (assignedDay !== undefined && !replacedSameDay(assignment, index, chunk)) {
          ledgerDay(ledger, assignedDay).broken = true;
        }
        return;
      }

      const completedAt = chunk.completedAt ?? assignment.doneByRound?.[chunk.round];
      const completedDay = calendarDay(completedAt);
      if (
        chunk.status === 'completed' ||
        (chunk.status === undefined && completedDay !== undefined)
      ) {
        const day = assignedDay ?? completedDay;
        if (day === undefined) return;
        const entry = ledgerDay(ledger, day);
        const late =
          assignedDay !== undefined &&
          completedDay !== undefined &&
          completedDay - assignedDay > ROUND_STREAK_GRACE_DAYS;
        if (late) entry.broken = true;
        else entry.kept += 1;
        entry.pages += chunk.pages.length;
        return;
      }

      // A legacy done mark without a readable time, or a pending chunk that an
      // older done mark already hides from the member: neither can be judged.
      if (chunk.status === undefined && completedAt !== undefined) return;
      if (isChunkCompleted(assignment, chunk)) return;
      if (
        assignedDay !== undefined &&
        today !== undefined &&
        today - assignedDay > ROUND_STREAK_GRACE_DAYS
      ) {
        ledgerDay(ledger, assignedDay).broken = true;
      }
    });
  }
  return ledger;
}

export interface RoundStreak {
  /** Rounds finished in a row up to now. */
  current: number;
  /** Assigned date (YYYY-MM-DD) of the first round in the current streak. */
  startedOn?: string;
  /** Assigned date of the round that most recently broke a streak. */
  brokenOn?: string;
  /** The best streak in the whole history. */
  longest: number;
}

export function roundStreak(ledger: RoundLedger): RoundStreak {
  let current = 0;
  let longest = 0;
  let startDay: number | undefined;
  let brokenDay: number | undefined;
  for (const day of [...ledger.keys()].sort((a, b) => a - b)) {
    const entry = ledger.get(day)!;
    if (entry.broken) {
      current = 0;
      startDay = undefined;
      brokenDay = day;
      continue;
    }
    if (entry.kept === 0) continue;
    if (current === 0) startDay = day;
    current += entry.kept;
    longest = Math.max(longest, current);
  }
  return {
    current,
    longest,
    ...(startDay !== undefined ? { startedOn: isoDate(startDay) } : {}),
    ...(brokenDay !== undefined ? { brokenOn: isoDate(brokenDay) } : {}),
  };
}

/**
 * Weighted 0–10 grade: 70% longest round streak (full credit at 30 rounds) and
 * 30% average completed pages per reading day (full credit at 10 pages).
 */
export function reliabilityGrade(longestStreak: number, averagePages: number): number {
  const weighted =
    0.7 * Math.min(longestStreak / RELIABILITY_STREAK_TARGET_ROUNDS, 1) +
    0.3 * Math.min(averagePages / RELIABILITY_PAGES_PER_DAY_TARGET, 1);
  return Math.round(weighted * 100) / 10;
}

function ledgerGrade(ledger: RoundLedger): number {
  const pageDays = [...ledger.values()].filter((entry) => entry.pages > 0);
  const pages = pageDays.reduce((total, entry) => total + entry.pages, 0);
  return reliabilityGrade(
    roundStreak(ledger).longest,
    pageDays.length === 0 ? 0 : pages / pageDays.length,
  );
}

/** Khatma-only planner grade straight from assignment history (unindexed readers). */
export function memberDistributionGrade(
  memberId: string,
  assignments: readonly Assignment[],
): number {
  return ledgerGrade(roundLedger(memberId, assignments, { calendarDay: utcCalendarDay }));
}

// -----------------------------------------------------------------------------
// Persisted planner history: `distributionHistory/{memberId}.dailyPages`.
//
// Format 2 is a flat JSON object `{ "v": 2, "<khatmaId>|<k|b|p>|<day>": n }`:
// rounds kept, a break flag, and completed pages per assigned day, per khatma.
// Each write replaces one khatma's entries from its whole assignment, so
// releases and corrections are picked up on the next write without drift.
// Every value stays numeric so clients built for format 1 never fail a finish.
// -----------------------------------------------------------------------------

export const DISTRIBUTION_HISTORY_FORMAT = 2;
const ENTRY_KEY = /^(.+)\|([kbp])\|(-?\d+)$/;

/** Format-2 entries without the version marker. */
export type DistributionHistoryEntries = Record<string, number>;

/** Read stored history; `undefined` for format 1 or anything unreadable. */
export function parseDistributionHistory(
  json: string,
): DistributionHistoryEntries | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return undefined;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return undefined;
  }
  const record = parsed as Record<string, unknown>;
  if (record.v !== DISTRIBUTION_HISTORY_FORMAT) return undefined;
  const entries: DistributionHistoryEntries = {};
  for (const [key, value] of Object.entries(record)) {
    if (ENTRY_KEY.test(key) && typeof value === 'number' && value > 0) {
      entries[key] = value;
    }
  }
  return entries;
}

export function serializeDistributionHistory(
  entries: DistributionHistoryEntries,
): string {
  return JSON.stringify({ v: DISTRIBUTION_HISTORY_FORMAT, ...entries });
}

/** Swap one khatma's entries for those derived from its current assignment. */
export function replaceKhatmaHistory(
  entries: DistributionHistoryEntries,
  khatmaId: string,
  memberId: string,
  assignment?: Assignment,
): DistributionHistoryEntries {
  const prefix = `${khatmaId}|`;
  const next = Object.fromEntries(
    Object.entries(entries).filter(([key]) => !key.startsWith(prefix)),
  );
  if (!assignment) return next;
  const ledger = roundLedger(memberId, [assignment], { calendarDay: utcCalendarDay });
  for (const [day, entry] of ledger) {
    if (entry.kept > 0) next[`${prefix}k|${day}`] = entry.kept;
    if (entry.broken) next[`${prefix}b|${day}`] = 1;
    if (entry.pages > 0) next[`${prefix}p|${day}`] = entry.pages;
  }
  return next;
}

/** The planner grade from stored entries, merging every khatma by date. */
export function distributionHistoryGrade(entries: DistributionHistoryEntries): number {
  const ledger: RoundLedger = new Map();
  for (const [key, value] of Object.entries(entries)) {
    const match = ENTRY_KEY.exec(key);
    if (!match) continue;
    const entry = ledgerDay(ledger, Number(match[3]));
    if (match[2] === 'k') entry.kept += value;
    else if (match[2] === 'b') entry.broken = true;
    else entry.pages += value;
  }
  return ledgerGrade(ledger);
}
