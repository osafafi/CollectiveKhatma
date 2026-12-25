# Operations brick

Owns: Firebase adapter, schema/rules, build, tests, emulator, deploy, CI.

Start files: `src/data/`, `firestore.rules`, `package.json`, `vite.config.ts`,
`.github/workflows/`.

Normal gate:

```text
npm run check
```

Focused test: `npm test -- tests/app/name.test.tsx`.
Service-worker change: `npm run check:service-worker` after a build.

Firestore transaction/rule change: run domain tests, data callers, then the opt-in
emulator smoke with Firestore emulator running. Record if not run.

`npm run seed` writes only to the local Firestore emulator and skips roster or
khatma collections that already contain data. Roster and khatma names describe
their test intent in the Emulator UI. Its default dataset contains
`KhatmaRoundPreviewTest`, a planner-generated halfway state with late and pending
readers; `KhatmaRolloverTest`, settled immediately before rollover; and the
full-Quran `KhatmaRedistributionTest`, with completed, loose-page, accumulated
hold, mixed Surah/loose, disabled, and ready-without-pages cases. Every seeded
khatma covers pages 1–604; its remaining pool reflects the scenario state. Use
`npm run seed -- --dry-run` to build and summarize all scenarios without reading
or writing emulator data. Seeded assignment chunks include explicit lifecycle
status/run references, and matching `distributionRuns` records make revision,
completion, and current-run behavior inspectable in the Emulator UI.

Distribution schema: `distributionRuns/{runId}` records a confirmed series-wide
run with number, mode, open/closed status, revision, khatma ids, timestamps, and
optional rollover pair. Khatmas mirror `currentDistributionRunId` and
`distributionRevision`. New chunks carry `id`, `runId`, `status`, and lifecycle
timestamps; readers remain backward-compatible with legacy `released` and
`doneByRound` data.

Member finish taps pass their captured timestamp to the assignment transaction,
including during offline queue replay. Both `completedAt` and `doneByRound` use
that timestamp. Only pending chunks through the tapped round are marked done.

`roster/{memberId}.distributionGrade` is the maintained khatma-only grade used
for new distribution rounds. `distributionHistory/{memberId}` holds a revision
and, in its `dailyPages` string (name kept for the rules), format-2 JSON:
`{"v":2,"<khatmaId>|k|<day>":rounds kept,"<khatmaId>|b|<day>":1,"<khatmaId>|p|<day>":pages}`
per assigned UTC day (`src/domain/readingStreak.ts`). Finishing or undoing a
round, an admin release, a member self-pause, removing a member, and deleting a
khatma replace that khatma's entries from its whole assignment in the same
transaction, then recompute the grade, so a release missed by another path (for
example a planner release) is picked up on that khatma's next write. Every value
is numeric so format-1 clients never write an invalid grade. A format-1 document
(`{"<day>":pages}`) only gets its revision bumped, keeping its stored grade,
until rebuilt. Corrupt history never blocks a finish. A reader without the
fields keeps using historical assignments. Current-round adjustment uses neither
the grade nor archive assignments. A rollover still validates reciter rotation
against khatma metadata. Member khatma targets exist only in the draft.

After deploying the app, rebuild every reader's history and grade with
Firestore Admin credentials (deploy `firestore.indexes.json` first if the
collection-group `memberId` index is missing). Dry-run is the default and prints
each reader's grade before and after:

```powershell
npx tsx scripts/backfill-distribution-history.ts --project=PROJECT_ID
npx tsx scripts/backfill-distribution-history.ts --project=PROJECT_ID --apply --confirm=REBUILD_DISTRIBUTION_HISTORY
```

The rebuild runs one Firestore transaction per reader, leaves source assignments
intact, and is safe to re-run or resume. Once a reader has a history document,
rules reject assignment completion or deletion writes that omit the matching
history revision bump, including from an older client.

Khatma create and update rules require full scope and 604 total pages. The data
adapter requires an ordinary new khatma to start with the exact 1–604 pool; an
atomic rollover may create N+1 with its first round already assigned, so its
persisted `remainingPages` is legitimately smaller at creation time. New UI and
rollover writes always create full-Quran khatmas.

Wirds are an additive series shape stored in the same `khatmas` collection with
`kind: "wird"`. Each has one current member, an active or archived lifecycle,
and exactly one content mode: selected Surahs, selected Juz, or editable custom
dua text. Daily completion records live at
`khatmas/{wirdId}/wirdCompletions/{memberId_date}`. They are immutable,
idempotent per member and local date, and retain the exact page snapshot used for
history and stats. Member changes append the former member to `pastMemberIds` so
their history remains visible. Legacy khatmas omit `kind` and keep their existing
schema and rules.

Feedback schema: `content/feedback/messages/{feedbackId}` is append-only at
submission time. Each document stores `memberId`, `memberName`, `message`,
`isRead`, and numeric `createdAt`. Create rules require unread 10–500-character
messages; updates may change only `isRead`; deletes remove one message document.
The admin retains its listener on demand, so member clients do not subscribe to
the inbox.

Daily prayer schema: optional `content/global.dailyDu3as` is an ordered string
array independent of optional `du3aText`. Missing, invalid, or empty means
disabled. `setDailyDu3as` validates and trims entries and compares
the original array inside a transaction before merging, rejecting stale admin
drafts. Rules allow optional text and at most 100 list entries; the adapter also
enforces nonblank strings, 12000 characters per entry, and 100000 total characters.
The existing global content subscription carries edits to both apps and caches
the list for offline use. Prayers are stored only in Firestore; neither the source
PDF nor a transcription is bundled or maintained in the repository. Production setup is
documented in [daily dua setup](../daily-duas.md). `daily-dua-emulator` tests
round-trip persistence, stale edits, field independence, and rule rejection.

The daily prayer UI uses the existing Firestore content listener rather than a
bundled list.

Roster schema: `roster/{memberId}.holdPages` is an optional boolean for backward
compatibility with existing documents. New members start with `false`; member
and admin controls may update it, and completing assigned pages resets it.
Legacy roster documents without `completedPages` are normalized to an empty
array at the Firestore read boundary. `roster/{memberId}.coverageCycles` is an
optional whole number the rules accept from zero up; the app writes it only in
the transaction that completes a member's personal khatma, so the rules and
the app must be deployed together (a push to `main` does both).

`npm run migrate:schema` performs a read-only production schema audit using the
web configuration in `.env` and reports counts without names or ids. Applying
safe additive defaults requires the explicit
`-- --apply --confirm=BACKFILL_SCHEMA` flags. Apply mode never deletes fields
and aborts before writing if it finds a partial/non-full khatma or an unsafe
roster page-history shape.

Hard rules:

- Only `src/data` imports Firebase.
- `firebase.ts` builds Firestore with `initializeFirestore`, not `getFirestore`,
  so it can set a local cache. `localCache.ts` picks the persistent IndexedDB
  cache when IndexedDB exists and the memory cache when it does not — Node (the
  emulator smoke test) and private-browsing modes, where forcing persistence
  stops the client from starting at all. The tab manager is the multi-tab one
  because member and admin share an origin and may be open together. This is
  what lets `onSnapshot` answer with no network; it costs ~21.9 kB gzip on both
  entries.
- `markRoundDone` and `clearRoundDone` run in transactions, and a Firestore
  transaction always reads from the server — the local cache does not help it.
  Offline it does not reject, it **hangs** (verified against a killed emulator),
  so nothing may wait on it unbounded. `src/app/operations/finishQueue.ts` holds
  a member's finish tap on the device and replays it on reconnect; every
  replayed write is raced against `REPLAY_TIMEOUT_MS` so one unreachable entry
  cannot hold the replay lock forever. Replay is safe because `markRoundDone` is
  idempotent — re-tapping a completed round is a no-op.
- `completeWirdDay` is also transactional and idempotent. The offline finish
  queue records the local completion date, content kind, and page snapshot at
  tap time, then replays that exact completion after reconnect. Quran Wird pages
  may therefore contribute again on each completed day; custom dua contributes
  zero pages while still contributing a completed reading day.
- An empty persistent cache arrives as a **ready** empty snapshot, not as a
  pending one. Listener status alone therefore cannot tell "nothing is cached
  on this device" apart from "nothing exists"; UI that must distinguish them
  has to look at whether it has anything to show. Verified against the emulator
  with the backend stopped.
- Firestore rules validate path and shape. They do not prove identity.
- App is static. No server or Cloud Functions.
- Never touch live Firebase or deploy unless user gives explicit authority.
- Production has two entries: `index.html` and the hidden admin HTML.
- The member entry ships `manifest.webmanifest`, PNG icons for standard,
  maskable, Apple touch, and favicon use. All install asset URLs remain valid
  under Vite's configured base path.
- `vite-plugin-pwa` generates `dist/sw.js`, which precaches the member shell
  only: its HTML, manifest, hashed JS/CSS/fonts, and icons. The mushaf under
  `quran/` is not precached. A fully installed update calls `skipWaiting` and
  claims clients automatically. Manual registration reloads once on controller
  replacement (not first install) and checks for updates right after it
  registers, on foreground return, focus, reconnect, and every 15 minutes while
  visible/online, with a one-minute throttle. No check waits for the one before:
  a phone that suspends the app mid-check can leave it unanswered for good.
  Worker scripts bypass the HTTP cache during update checks.
- An installed app does not update the moment a deploy lands. It runs its stored
  shell until one of those checks reaches the new `sw.js`, downloads the new
  shell (about 2 MB) and reloads once. Pulling down does not reload an installed
  app on iPhone, and switching back to an app that was left open only checks
  once a minute. Closing the app fully and opening it again is the sure way.
  The site cannot push a cache clear: GitHub Pages sends no `Clear-Site-Data`
  header, and that header would also wipe the member's saved name.
- Settings has a manual way out, `refreshApp` in
  `src/app/member/install/appUpdate.ts` behind `AppUpdateCard.tsx`: it asks the
  site for `sw.js` first (nothing is thrown away offline), unregisters this
  app's worker, deletes this app's `workbox-precache…` cache only, and reloads.
  Local storage (member identity, settings) and `quran-mushaf-v1` stay. The card
  also shows the app's version: the time of the commit the bundle was built
  from (`scripts/app-version.ts`, injected as `__APP_VERSION_TIME__`), which
  lands in the lazy Settings chunk. So every commit pushed to `main` is a new
  version that installed apps fetch and reload for once, docs-only commits
  included; re-running a deploy of the same commit is not.
- A stored shell keeps asking the site for files outside its precache. Anything
  under `public/` that a shipped shell loads by URL must stay on the site until
  no phone runs that shell. `public/icons/*.svg` is such a case: the shell from
  before the design refresh (2026-12-25) draws its bottom bar from them, and
  removing them left phones that had not updated yet with an empty bar. Nothing
  in the current code reads them; `app-update` guards that they stay. They can
  go once phones have had a few weeks to update.
- The mushaf is cached at runtime rather than precached: the worker serves
  `quran/**.json` cache-first out of `quran-mushaf-v1`, and
  `src/app/member/install/mushafPrefetch.ts` sweeps the whole dataset in after
  first paint — 604 pages plus `surahs.json` and `index.json`, ~320 kB gzipped.
  The dataset is immutable, so nothing revalidates. Rewriting it with
  `npm run build:quran` means bumping `QURAN_CACHE_NAME` in
  `scripts/sw-routes.ts` and deleting the superseded cache by hand —
  `cleanupOutdatedCaches` prunes precaches, not this one.
  `npm run check:service-worker` fails the build if the route goes missing.
- `npm run build:tafsir` generates [versioned QuranEnc pages](quran-data.md#tafsir-and-word-meanings).
  They use the same cache-first route on demand, outside the mushaf sweep.
  Change the edition folder for new bytes. The worker gate rejects precached
  `quran/tafsir/` files.
- Streamed recitation audio is never cached. The MP3s come cross-origin from
  EveryAyah and its mirror, which no worker route matches (the mushaf route is
  scoped to the base path and to `.json`), so they go straight to the network;
  `tests/tooling/sw-routes.test.ts` guards that. Offline audio would need Range
  support and CORS-only responses, and is deliberately not offered.
- The precache manifest is world-readable, so it must never name the hidden
  admin entry or the chunks only that entry reaches.
  `scripts/pwa-precache.ts` removes them from the graph in
  `dist/.vite/manifest.json`, and `npm run check:service-worker` fails the build
  if any reaches `sw.js`. `navigateFallback` is allowlisted to the base path
  alone so the admin entry keeps reaching the network and its name stays out of
  the worker.

Update this doc when commands, schema, rules, CI, entries, emulator, or deploy flow changes.
