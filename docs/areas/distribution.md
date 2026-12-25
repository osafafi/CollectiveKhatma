# Distribution brick

Owns: round planning, assignment, warning streak, release, redistribution, rollover.

Start files:

- Pure plan: `src/domain/distribution.ts`
- Personal khatma (which pages are new to a reader): `src/domain/coverageCycle.ts`,
  written by `src/data/coverage.ts`
- Preview/revision model: `src/domain/distributionDraft.ts`
- Scope math: `src/domain/assignment.ts`
- Transaction: `src/data/distribution.ts`
- UI write door: `src/app/operations/writeOperations.ts`
- Admin trigger: `src/app/admin/pages/HomePage.tsx`
- Member result: `src/app/member/KhatmaLandingPage.tsx`

Flow: admin prepares a frozen series preview -> adjusts constrained decisions ->
confirms -> Firestore transaction rebuilds/revision-checks the preview ->
subscriptions -> store -> both apps.

Tests: domain `distribution`, `coverage-cycle`, `assignment`, `rotation`, `progress`;
data `coverage`; `admin-home`, `admin-integration`, `member-khatma-routes`;
emulator smoke for transaction changes.

Hard rules:

- Wird records never enter khatma assignment, distribution, release, or rollover.
  UI selectors and transactional data adapters both enforce this boundary; a
  legacy document with no `kind` remains an ordinary khatma.
- Pending pages stay with the reader and normally block a new chunk until the
  admin releases them or the member pauses themselves. A reader with
  `Person.holdPages` enabled keeps receiving one new chunk per distribution;
  every unread round remains assigned and their warning streak still advances.
  An admin-only pause does not release held pages.
- Quran pages 1 and 2 are free loose pages: they remain assigned from the front
  of the pool but do not consume loose-page capacity. A capacity of two at the
  beginning of the Quran therefore receives pages 1–4.
- A member self-pause atomically marks them disabled, releases every pending
  chunk they hold across active khatmas, resets those warning streaks, and merges
  the pages into each sorted pool.
- Remaining pages stay sorted.
- Loose-page distribution advances from the oldest remaining pages as a front
  block. It does not skip a page inside the block just because the selected
  reader completed that page in an earlier khatma.
- Personal khatma. `Person.completedPages` holds the different pages a member
  has read since they last covered the whole Quran, and `Person.coverageCycles`
  counts the times they have. A finish (round or Quran Wird day) adds its pages
  to the set. When that brings the set to all 604 pages, the count goes up by
  one and the set starts again in the same transaction; pages of that finish
  that were already in the set are kept, as the first pages of the next one. A
  stored set that already holds every page (documents written before the count
  existed, or by an installed older app version, which only ever adds pages) is
  treated as finished: it counts as empty for planning, and the member's next
  finish counts it and starts the next one. Undoing a finish removes its pages
  from the set but never takes back a counted personal khatma.
- New-round previews prioritize ready readers by a khatma-history reliability
  grade (70% longest round streak, 30% pages per credited day), using completed
  history across all khatmas. The streak follows the member round-streak rule
  (`src/domain/readingStreak.ts`): days without a round never break it; a round
  finished, still unread, or released more than 3 days after its assigned date
  does. Lateness uses the UTC day of the saved finish or release time, and legacy
  history without a valid assignment date is credited on that UTC day.
  Higher grades receive older khatma pools first; lower grades
  receive the following pools as the older ones drain. Equal grades prefer fewer
  front-block gaps, then rotated roster order. Pending-page blocking and warning
  updates still apply.
- New pages for each reader. The grade settles which khatma a reader draws
  from, and nothing else. The readers of one khatma are then served in the
  order that hands them the fewest pages they have already read in their
  personal khatma, counting pages they still hold unread as read. The pool is
  still cut from the front in consecutive blocks; only who gets which block
  changes. An order is allowed only if every reader ends up with exactly the
  load the grade order gives them, so the short last chunk of a drained khatma
  stays with the reader the grades left it to, and a whole Surah or Juz stays
  with the reader it was chosen for. The grade order wins every tie, and stays
  untouched when it repeats nothing. The search is a fixed sequence of trial
  orders, so the preview and the confirming transaction always agree. It
  lowers repeats; it cannot rule them out, because on a given day a reader can
  only be given pages that are at the front of the khatma that day.
- Current-round adjustment retains clean-before-flagged priority, front-block
  gap minimization, least overlap with the reader's personal khatma, and
  rotated roster tie-breaking.
- `capacities.surahs` is a Surah id and `capacities.juz` is a Juz number; each
  selected whole unit is pulled from wherever it remains in the pool, so an
  explicit whole-unit addition may make the final combined chunk non-consecutive.
- The khatma detail page derives selectable Surah capacities from the same
  page-to-Surah map: every page in the Surah unit must still be in
  `remainingPages`, so partially read or currently held Surahs are excluded.
- The admin explicitly starts each round. `lastDistributionDate` is display/audit
  metadata only; it is not a 24-hour or same-date business rule.
- The khatma detail can atomically drain its entire remaining pool into one
  participant's manual pending chunk. This always advances to a fresh khatma
  round (so legacy `doneByRound` marks cannot pre-complete it) and stamps the
  local assignment date; it does not create a series-wide `DistributionRun`.
- A confirmed series-wide `DistributionRun` is `open` until the next run closes
  it. A current-round adjustment increments that run's revision. New assignment
  chunks reference the run and have an explicit `pending`, `completed`, or
  `released` status; legacy `doneByRound`/`released` fields remain readable.
- The preview covers every active N/N+1 khatma in the series and shows exact
  allocations, retained pending pages, releases, skips, and rollover. The admin
  sees proposed assignments first; optional collapsed controls allow including
  or excluding a reader, changing that round's loose-page capacity, and choosing
  keep/release/add for pending pages. New-round controls also show each reader's
  reliability grade and let the admin target any active khatma or the new rollover.
  An exact target overrides automatic placement, never spills to another khatma,
  and skips the reader when its pool is empty. A new target can start N+1 while N
  still has pages; creation still requires rollover acknowledgment. Targets do not
  bypass pending-page decisions and are not available in current-round adjustment.
- Proposed chunks can swap recipients only within the same khatma. Compatible
  recipients have exactly equal loose-page capacities and matching Surah/Juz
  capacity settings. The swap moves the whole proposed chunk and never exposes
  raw page ownership.
- Confirm is atomic and rejects a stale `sourceRevision`; crossing from N to N+1
  needs an explicit acknowledgment on the same decision screen. The transaction
  validates rollover metadata only when the rebuilt plan actually crosses that
  boundary, so unused next-khatma metadata cannot block an ordinary round. The
  revision canonicalizes Firestore map keys and the order of each reader's
  personal-khatma pages, so semantically identical listener and transaction
  snapshots compare equally. A finish between preview and confirm changes those
  pages and therefore makes the preview stale.
  Confirmation reads maintained distribution grades from roster documents already
  needed for current capacities and eligibility. Changed grades invalidate a new
  round preview. Current-round adjustment uses only active assignments and roster
  state. Rollover additionally rereads khatma metadata to validate the reciter,
  with no archive assignment reads for backfilled readers. Confirmation reads
  independent documents in bounded groups.
- Until backfilled, a reader without a stored grade still uses their historical
  assignments with the same formula. Rebuilding stored history changes the read
  path without deleting any source records.
- Current-round adjustment recalls and reassigns unread loose pages only among readers whose
  loose-page chunk was fully recalled. Finished readers receive nothing new;
  preserved Surah and Juz pages stay held. The reshuffle stays in the current
  round, does not increment `roundCount`, and cannot roll over into a new khatma.
- Chunk never crosses khatmas. Rollover can leave N and N+1 active.
- Marking accumulated pages done stamps every pending round in that assignment,
  clears the member's warning streak across every active khatma in the series,
  and leaves `Person.holdPages` unchanged. That preference is persistent and is
  changed only when the member or an admin toggles it manually. Manual release,
  redistribution, and a member self-pause recall every accumulated pending loose
  chunk rather than leaving older held pages behind.
- Member warning level is private from other members.

Update this doc when planner, transaction, round state, or warning behavior changes.
