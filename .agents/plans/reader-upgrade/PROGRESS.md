# Reader upgrade progress log (temporary)

Append one line per finished step, newest last. Do not rewrite earlier lines.
Format: `- YYYY-MM-DD HH:MM | who | task | what changed | checks run`

- 2026-12-24 | Claude | setup | Codex CLI 0.167.0 verified on gpt-6.3-astra, effort medium | smoke run ok
- 2026-12-24 | Claude | T1 | Root cause found from live data, read-only; see PLAN.md | none yet
- 2026-12-24 | Claude | T4 | QuranEnc verified as source: arabic_moyassar, arabic_seraj; reuse allowed with attribution, version, unchanged text | API probed
- 2026-12-24 | Claude | setup | Branch feat/reader-upgrade and Codex worktree C:\tmp\Ranqur-codex on feat/reader-upgrade-tafsir created | none
- 2026-12-24 16:08 | Codex | T4 | Mapped page files and runtime route, verified both versions 1.0.1 and newline-delimited words | clean branch, QuranEnc list, edition pages and surah samples checked
- 2026-12-24 16:11 | Codex | T4 | Added generator, catalog, loader, word helper, precache guard and coverage tests | npm run typecheck passed
- 2026-12-24 16:11 | Codex | T4 | Generated Al-Moyassar v1.0.1 | 604 pages, 6236 unique ayat, no empty explanations
- 2026-12-24 16:12 | Codex | T4 | Generated Al-Siraj and documented editions, refresh and cache behavior | build:tafsir passed, 3654 nonempty entries, 1519 multiline, all lines parsed, lint passed
- 2026-12-24 16:12 | Codex | T4 | Verified all pages, URL routing, caching, error retries and word parsing including extra colons | 13 focused tests passed
- 2026-12-24 16:13 | Codex | T4 | Reviewed diff and verified all 1208 dist files byte-for-byte and cache-first route | npm run check passed typecheck, lint, 549 tests (4 skipped), build, worker and docs, failed format:check on 340 untouched files (CRLF observed). Changed-file Prettier and git diff --check passed
- 2026-12-24 16:21 | Codex | T5 | Mapped reader gestures, dialog, storage, catalog and worker paths | clean branch and test harness reviewed
- 2026-12-24 16:23 | Codex | T5 | Wired holds, selection, persisted hint and scoped idle prefetch into three readers | reviewed shared-file diff
- 2026-12-24 16:25 | Codex | T5 | Added responsive sheet, attribution, copying, retry and system Back support | typecheck passed after correcting retry label
- 2026-12-24 16:25 | Codex | T5 | Added gesture, reader and idle queue tests, fixed focus after retry and documented behavior | 50 focused tests passed across four files
- 2026-12-24 16:26 | Codex | T5 | Reviewed final reader diff and verified build, service worker, docs and formatting | git diff --check and npm run check passed, 560 tests passed and 4 skipped
- 2026-12-24 16:23 | Claude | T1 | Du'a rule moved to `src/domain/khatmaDua.ts`; reciter is asked for 7 days after the khatma closes; unanswered listener no longer counts as drained; commit e932919 | 15 focused tests, old code fails 3 of them
- 2026-12-24 16:28 | Claude | T2, T3 | Du'a button in the assigned and Wird reader bars, shared `DuaDialog`, `MushafPageFrame` book edge in all three readers; commit 2ab8601 | 58 focused tests, typecheck, lint, browser check at 375 px
- 2026-12-24 16:31 | Claude | T4, T5 | Reviewed Codex's diffs and committed them on feat/reader-upgrade-tafsir (2b3d931, d87d96d) | read every changed file
- 2026-12-24 16:32 | Claude | T6 | Merged feat/reader-upgrade-tafsir into feat/reader-upgrade, four conflicts resolved (page frame wraps the page, sheet props stay); commit c1a0031 | 83 focused tests
- 2026-12-24 16:38 | Claude | T6 | Visual pass: long quoted ayat fold behind a fade, selected ayah uses the emerald wash, du'a icon redrawn as two open palms | browser check light, dark, 375 px and 1280 px; 2 new tests
- 2026-12-24 16:40 | Claude | T9 | Full check on the integration branch | typecheck, lint, 576 tests (4 skipped), build, service worker, docs pass; format fixed for this log and AGENTS.md line endings
- 2026-12-24 17:45 | Codex | P1 | Compact khatma and blue Wird heroes with a 44px RTL link and two-line titles | route tests, Chrome samples at 360/375/400 in both modes
- 2026-12-24 17:45 | Codex | P1 | Reusable gold finish action and equal grid rows for round actions | theme and route tests, full check passed
- 2026-12-24 17:45 | Codex | P1 | Pending reading and insights before one personal account card | personal settings tests, full check passed
- 2026-12-24 17:45 | Codex | P1 | Rounded member and admin status and navigation icons, reader exclusions preserved | 144 focused tests, npm run check passed (576 passed, 4 skipped)
- 2026-12-24 17:51 | Codex | P2 | Added personal counts, transform ring and live bar fills | 45 focused tests passed
- 2026-12-24 17:51 | Claude | C1+C2 | Mushaf running head and folio, swipe page turn with slide, chevron icons, 🤲 on the du'a button (a28cb25) | 56 reader/recitation/swipe tests; browser check at 375 px: swipe 10 to 11, slide side, light and dark
- 2026-12-24 17:51 | Claude | C3 | Khatma completion screen rebuilt: star emblem, three figures from `khatmaSummary`, framed du'a (bfe9690) | 13 completion and summary tests; browser check light and dark with a completed khatma in the emulator
- 2026-12-24 17:53 | Claude | P1 | Reviewed, committed (acdd02e) and merged Codex P1 (30b3cf5); gold finish button adopted in the assigned reader (ae52dd9) | tsc, eslint, 49 route/personal/reader tests; three review findings logged in PLAN.md
- 2026-12-24 17:54 | Codex | P2 | Added accessible list and landing skeletons and exported scaled MushafPageSkeleton | feedback and member suites passed
- 2026-12-24 17:54 | Codex | P2 | Added route-name screen entrance outside page changes | both readers turned 48 to 49 without remount, 49 focused tests passed
- 2026-12-24 17:55 | Codex | P2 | Drew standalone dua-1, dua-2 and dua-3 SVGs | XML, path counts, stroke widths and 24px geometry reviewed
- 2026-12-24 17:57 | Codex | P2 | Updated member-app and shared-ui docs, reviewed diff and rendered icons at 24px | npm run check passed (583 passed, 4 skipped), git diff --check clean
- 2026-12-24 18:01 | Claude | C5 | Reviewed, committed (b00b922) and merged Codex P2 (03c373b); page skeleton wired into the readers, completion figures count up, P1 review findings fixed (b4abb40, a57183c) | browser check at 375 px of list, landing, personal, reader and completion screens
- 2026-12-24 18:01 | Claude | T9 | Full check on the integration branch after both merges | `npm run check` exit 0: typecheck, lint, 595 tests (4 skipped), build, service worker, docs, format
- 2026-12-24 18:04 | Claude | C4 | Du'a button uses the user's pick, candidate 3 (cupped hands under a spark) as `DuaHandsIcon`; emoji and earlier drawing removed | 109 reader/recitation/component tests; browser check: icon on the bar at 375 px, dialog opens
