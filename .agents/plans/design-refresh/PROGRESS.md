# Progress log (temporary, delete before merging to main)

- 2026-12-25 09:00 Claude: branch `feat/design-refresh`, emulator seeded with Arabic demo data.
- 2026-12-25 09:10 Claude: before screenshots captured (member and admin, 390px, light).
- 2026-12-25 09:12 Codex: design consult answered ("the living manuscript": porcelain palette, illuminated
  corner, silk bookmark, today-first home, pending-first admin with share reminder).
- 2026-12-25 09:15 Claude: plan written, Codex started on task 2 in `C:\tmp\Ranqur-codex` (`codex/icons`).
- 2026-12-25 09:14 Codex: Drew the three glyph families and registered the typed names.
- 2026-12-25 09:15 Codex: Implemented AppIcon layers, theme tones, sizing and accessibility.
- 2026-12-25 09:17 Codex: Added rendering and accessibility tests. All three passed using the Vitest runner loader.
- 2026-12-25 09:18 Codex: Generated icon-gallery.html, reviewed light and dark at 16 and 32 px, and refined khatmas, mushaf, rosette, round and distribute.
- 2026-12-25 09:19 Codex: TypeScript, scoped ESLint and Prettier passed. Vitest runner passed 598 tests with 4 skipped. Default npm run check stopped at read-only node_modules/.vite-temp.
  2026-12-25 09:35 | Codex | Traced dashboard and roster reads, writes, planner readiness and draft tests.
  2026-12-25 09:38 | Codex | Implemented live dashboard, Arabic reminders and compact roster controls.
  2026-12-25 09:42 | Codex | Reviewed 390px light and 320px dark emulator screens, including expanded roster. Updated admin rules and tests.
  2026-12-25 09:43 | Codex | Verified 30 focused and 601 full-suite tests passed, 4 skipped. TypeScript, ESLint, Prettier, build, service worker and docs passed separately with runner workaround for Vite cache. Stopped server and removed shots.
  2026-12-25 09:57 | Codex | Reviewed 6a, before screenshots, admin drafts and write boundaries.
  2026-12-25 09:59 | Codex | Built series list, creation dialog, member controls and searchable Wird picker.
  2026-12-25 10:01 | Codex | Shared compact planner across Home and detail, flattened proposals, labelled feedback and grouped settings.
  2026-12-25 10:06 | Codex | Verified 390px light and dark and 320px layouts. Tightened swap labels and collapsed creation capacities. Updated both docs.
  2026-12-25 10:07 | Codex | 79 focused tests passed. 48 phone states checked with no horizontal overflow. Removed screenshots and stopped Vite.
  2026-12-25 10:09 | Codex | Final checks passed for types, lint, format, admin icons, build, service worker and docs. Vitest 609 passed, 4 skipped, 1 member-reader swipe failure reproduced alone at line 476. npm check requires Vite runner workaround.
  2026-12-25 10:17 | Claude | Merged Codex 6a and 6b, rebuilt the swipe as a carousel, polished member screens, swept old icons, updated docs, full check green (610 tests), before/after gallery created as an artifact.
  2026-12-25 10:57 | Codex | 7b feat/page-turn uncommitted. Two-way outer-edge fold, centre slide unchanged. 48 focused passed, full rerun with 4 workers 622 passed / 4 skipped, types green. ESLint and npm check blocked by 6 existing personAppearance.ts regex errors. Touch review pending.
  2026-12-25 10:57 | Codex | 7a admin grades aligned, paused members last and struck through, settings and card icons added. Phone snapshots 360/390/430 OK. Types, changed-file lint and 617 tests passed (4 skipped). Repo lint blocked by six existing personAppearance.ts regex errors. Uncommitted.
  2026-12-25 11:40 | Claude | Round 2 (owner's feedback): swipe gutter and deeper spine shade, ring percentage centred, icons on every settings and personal card, names kept text only (code and the live roster: 50 names cleaned, 46 emoji moved to the field), Codex 7a merged, screen index docs/screens.md added, full check green (624 tests). Codex 7b committed on feat/page-turn with feat/design-refresh merged in.
  2026-12-25 12:05 | Claude | Round 3 on feat/page-turn (owner's feedback: the fold was rigid and flat): diagonal crease led by the corner nearer the finger, steered by the finger's path, straightening at the spine; geometry in reader/pageFold.ts with its own tests; settle redrawn per frame. Full check green (643 tests). Owner tests on :5174, then asks for the merge to main.
