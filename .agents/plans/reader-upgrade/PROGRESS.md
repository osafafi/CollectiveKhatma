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
