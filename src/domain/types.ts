/**
 * Domain types — the shape of the app's data, independent of Firestore and the
 * DOM. These mirror the Firestore collections documented in ARCHITECTURE.md.
 */

/** Default daily page capacity offered when the admin creates a person. */
export const DEFAULT_PAGES_PER_DAY = 2;

/** A person in the global roster. Firestore: `roster/{id}` */
export interface Person {
  id: string;
  /** Display name — unique across the whole roster (enforced at creation). */
  name: string;
  /** Free-form note (e.g. "husband of Sara"); metadata only, never identity. */
  note?: string;
  /**
   * Optional avatar chosen by the person. When absent, avatar surfaces derive
   * initials from the display name.
   */
  emoji?: string;
  /**
   * The different pages this person has read in their current personal
   * khatma, across every group khatma and Quran Wird. Distribution prefers
   * pages that are not in it yet. Once it holds all 604 pages the next finish
   * starts it again and adds one to {@link coverageCycles}
   * (`src/domain/coverageCycle.ts`).
   */
  completedPages: number[];
  /** How many times this person has read every page of the Quran. */
  coverageCycles?: number;
  /** Transactionally maintained khatma-only grade used by the distribution planner. */
  distributionGrade?: number;
  /**
   * How many pages this person receives per distribution round — their chunk
   * size. Admin-set when adding them, editable at any time (e.g. 1, 5, or ~20
   * for a juz). Defaults to {@link DEFAULT_PAGES_PER_DAY}.
   */
  pagesPerDay: number;
  /**
   * When `false`, the person is temporarily paused (e.g. menstruation) and is
   * skipped by distribution across all their khatmas until re-enabled, without
   * being removed from the roster. Defaults to `true`.
   */
  enabled: boolean;
  /**
   * When true, unread assignments may accumulate across distribution rounds.
   * The warning streak still advances normally. Completing the accumulated
   * pages switches this back off automatically.
   */
  holdPages?: boolean;
  createdAt: number;
}

/**
 * A member's per-round reading capacity within a khatma (REQUIREMENTS §4). The
 * three fields are ADDITIVE: the member receives `pages` loose pages PLUS the
 * selected `surahs` Surah PLUS the selected `juz` Juz, wherever those whole
 * units remain in the khatma's page pool. Stored per-khatma in
 * {@link Khatma.capacities}. A solo reader assigned the first Juz uses
 * `{ pages: 0, surahs: 0, juz: 1 }`.
 */
export interface MemberCapacity {
  /** Loose pages served from the front of the pool. */
  pages: number;
  /** A specific surah to assign, by id (1..114); read once from the pool. 0 = none. */
  surahs: number;
  /** A specific Juz to assign, by number (1..30); read once from the pool. 0 = none. */
  juz: number;
}

export type ReadingSeriesKind = 'khatma' | 'wird';
export type KhatmaStatus = 'active' | 'completed';
export type ReadingSeriesStatus = KhatmaStatus | 'archived';
export type DistributionRunStatus = 'open' | 'closed';
export type AssignmentChunkStatus = 'pending' | 'completed' | 'released';

/** One explicitly confirmed, series-wide distribution operation. */
export interface DistributionRun {
  id: string;
  seriesId: string;
  number: number;
  status: DistributionRunStatus;
  revision: number;
  mode: 'new-round' | 'adjust-current';
  khatmaIds: string[];
  openedAt: number;
  updatedAt: number;
  closedAt?: number;
  rollover?: { fromKhatmaId: string; toKhatmaId: string };
}

/**
 * What a khatma should cover. The admin picks one of these; the UI resolves it
 * to a flat page pool with `resolvePageScope` (see `assignment.ts`) — the full
 * mushaf, a page range, or whole chapters (REQUIREMENTS §5). Stored on the
 * {@link Khatma} so the next khatma in the series can re-derive its pool at
 * rollover.
 */
export type PageScope =
  | { kind: 'full'; totalPages?: number }
  | { kind: 'range'; fromPage: number; toPage: number }
  | { kind: 'surahs'; surahIds: number[] }
  | { kind: 'juz'; juzIds: number[] }
  | { kind: 'dua' };

/**
 * A group reading. Firestore: `khatmas/{id}`
 *
 * Khatmas are open-ended (no fixed duration): pages are handed out in
 * admin-triggered distribution rounds and the khatma completes when every page
 * has been read. Khatmas belong to a named series ("أهل القرآن 1", "… 2", …);
 * when a pool drains mid-round, distribution seals khatma N and auto-creates
 * N+1, so two khatmas of a series can briefly coexist (REQUIREMENTS §5).
 *
 * Invariants (see also CLAUDE.md):
 * 1. Every scope page is in exactly one of: a non-released assignment chunk,
 *    or `remainingPages`.
 * 2. `remainingPages` is always ascending; distribution shifts from the front;
 *    released pages merge back in sorted position (so they re-serve first).
 * 3. A confirmed series-level run owns the round boundary. The local date is
 *    informational metadata; current-round adjustment changes the open run's
 *    revision without advancing `roundCount`.
 */
export interface Khatma {
  id: string;
  /** Missing on legacy documents and therefore treated as `khatma`. */
  kind?: ReadingSeriesKind;
  /** Stable across the whole series; minted when the series is first created. */
  seriesId: string;
  /** Series display name (e.g. "أهل القرآن") — the number is appended in the UI. */
  seriesName: string;
  /** Optional filename from public/khatma-images. Omitted series use the placeholder. */
  imageName?: string;
  /** 1-based position in the series; incremented at each rollover. */
  seriesNumber: number;
  /** Pages the khatma covers (default 604). Equals the resolved scope size. */
  totalPages: number;
  /** What this khatma covers — re-resolved to seed the next khatma at rollover. */
  scope: PageScope;
  /** Roster member ids taking part. */
  memberIds: string[];
  /**
   * Per-member reading capacity for THIS khatma (memberId -> capacity). Every
   * member id has an entry. Copied forward at rollover so the next khatma keeps
   * the same pace.
   */
  capacities: Record<string, MemberCapacity>;
  status: ReadingSeriesStatus;
  /** Pages not yet held by any live chunk, ascending. Starts as the full pool. */
  remainingPages: number[];
  /** How many distribution rounds have run against THIS khatma. */
  roundCount: number;
  /** ISO date (YYYY-MM-DD) of the last distribution, for display/audit only. */
  lastDistributionDate?: string;
  /** The open series-wide run that most recently changed this khatma. */
  currentDistributionRunId?: string;
  /** Mirrors the open run revision for dashboard and stale-preview metadata. */
  distributionRevision?: number;
  /**
   * The single member designated to recite du3a2 al-khatma for THIS khatma.
   * Chosen by rotation at creation/rollover so the duty spreads across cycles
   * (REQUIREMENTS §7).
   */
  duaReciterId: string;
  /** Epoch ms when the khatma was marked completed (drives the series history). */
  completedAt?: number;
  /** Wird-only: previous assignees retained so their statistics/history stay readable. */
  pastMemberIds?: string[];
  /** Wird-only: custom text when `scope.kind === 'dua'`. */
  wirdDuaText?: string;
  /** Wird-only: total accepted daily completions across all assignees. */
  completionCount?: number;
  createdAt: number;
}

/** One immutable daily completion in `khatmas/{wirdId}/wirdCompletions/{id}`. */
export interface WirdCompletion {
  id: string;
  memberId: string;
  date: string;
  completedAt: number;
  contentKind: 'quran' | 'dua';
  /** Snapshot of the Quran pages read that day; empty for a custom du'a. */
  pages: number[];
}

/**
 * One chunk of pages handed to a member in one distribution round.
 * Append-only history on the {@link Assignment}.
 */
export interface RoundChunk {
  /** Stable identity for new-schema chunks; legacy chunks omit it. */
  id?: string;
  /** Series-level distribution run that created this chunk. */
  runId?: string;
  /** Explicit lifecycle for new chunks; legacy fields remain readable. */
  status?: AssignmentChunkStatus;
  /** Khatma-local round number, 1-based (matches `Khatma.roundCount` sequence). */
  round: number;
  /** ISO date (YYYY-MM-DD) the chunk was distributed. */
  date: string;
  /** Ascending page numbers; may be empty (pool drained that round). */
  pages: number[];
  /** The subset of `pages` assigned by loose-page capacity. */
  loosePages: number[];
  /** Loose pages recalled by a redistribution, retained as audit history. */
  redistributedPages: number[];
  /**
   * Set when the member missed the round: the pages were returned to the pool
   * and reassigned. The chunk is kept as history; it can never be marked done.
   */
  released?: true;
  completedAt?: number;
  releasedAt?: number;
  releaseReason?: string;
}

/**
 * One member's assignment history within a khatma.
 * Firestore: `khatmas/{khatmaId}/assignments/{memberId}`
 *
 * Usually only the last non-empty chunk is pending. A member with
 * `Person.holdPages === true` may keep several pending chunks until they mark
 * the accumulated pages done together.
 */
export interface Assignment {
  memberId: string;
  /**
   * Append-only distribution history. A redistribution may append a replacement
   * chunk in the same round after marking the recalled chunk released.
   */
  rounds: RoundChunk[];
  /** `round` -> completedAt epoch ms. A present key means that round is done. */
  doneByRound: Record<number, number>;
  /** Consecutive missed rounds; 0 = clean. Drives the warning level. */
  missedStreak: number;
}

/**
 * Admin-facing warning derived from {@link Assignment.missedStreak}:
 * 0 → none, 1 → yellow (⚠), 2+ → red. Cleared by the admin at any time by
 * resetting the streak to 0.
 */
export type WarningLevel = 'none' | 'yellow' | 'red';

/** Global, admin-editable content. Firestore: `content/global` */
export interface GlobalContent {
  /** du3a2 al-khatma shown on completion (REQUIREMENTS §7). */
  du3aText?: string;
  /** Ordered daily rotation stored only in Firestore. Missing or [] disables it. */
  dailyDu3as?: string[];
}

/** One append-only feedback message. Firestore: `content/feedback/messages/{feedbackId}` */
export interface MemberFeedback {
  /** Auto-generated Firestore document id. */
  id: string;
  memberId: string;
  /** Snapshot of the roster name when the message was submitted. */
  memberName: string;
  message: string;
  isRead: boolean;
  createdAt: number;
}
