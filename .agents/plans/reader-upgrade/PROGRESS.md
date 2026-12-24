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
