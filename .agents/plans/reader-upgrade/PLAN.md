# Reader upgrade plan (temporary)

Delete this folder before merging to `main`. Brick docs under `docs/areas/` hold
the lasting truth; this file only coordinates the work.

- Integration branch: `feat/reader-upgrade` (checkout `C:\tmp\Ranqur`, owner Claude).
- Codex branch: `feat/reader-upgrade-polish` (worktree `C:\tmp\Ranqur-codex`),
  earlier `feat/reader-upgrade-tafsir` (merged). Claude reviews, commits and
  merges Codex's work into the integration branch.
- Codex runs as `gpt-6.3-astra`, reasoning effort `medium`.
- Log: every finished step gets one line in [PROGRESS.md](PROGRESS.md).
- Status values: `todo`, `doing`, `review`, `done`, `blocked`.

## Tasks

| ID  | Task                                         | Owner  | Status | Depends on |
| --- | -------------------------------------------- | ------ | ------ | ---------- |
| T1  | Fix missed du'a al-khatma screen             | Claude | done   | none       |
| T2  | Du'a button in the reader's bottom bar       | Claude | done   | Q2         |
| T3  | Book-edge effect on mushaf pages             | Claude | done   | Q1         |
| T4  | Tafsir + word-meaning dataset, loader, tests | Codex  | done   | Q3         |
| T5  | Long-press verse sheet with tabs             | Codex  | done   | T4         |
| T6  | Merge T4/T5, visual pass on the sheet        | Claude | done   | T5         |
| T7  | UI/UX audit and proposal list                | Claude | done   | none       |
| T8  | Build the audit items the user picks         | Split  | doing  | T7 answer  |
| T9  | `npm run check`, docs, delete this folder    | Claude | doing  | all        |

## Answers from the user (2026-12-24)

- Q1, book edge: yes, proportional. Odd pages show the page stack on the right
  and the spine shade on the left, even pages mirror it, and the thickness
  follows the position in the mushaf.
- Q2, the new button opens the du'a of khatm al-Quran from admin Settings.
- Q3, tafsir editions: التفسير الميسر plus السراج في بيان غريب القرآن, both from
  QuranEnc, bundled offline.

## Still open before merging to `main`

- T8: the user picks the du'a button's icon (🤲 now, three drawn candidates in
  `dua-icons/`).
- Real-phone checks of the page swipe: iOS and Android edge-swipe back gestures,
  swipe against vertical scrolling, and the slide on a slow phone.
- Real-phone checks of the press-and-hold sheet: iOS callout and selection,
  Android context menu and vibration, clipboard, offline tafsir in the
  installed PWA.
- Delete `.agents/plans/reader-upgrade/` and the worktree `C:\tmp\Ranqur-codex`.

## T1. Missed du'a al-khatma screen (Claude)

Cause, confirmed on live data (read-only): `MemberCompletionInterrupt` only looks
at khatmas whose status is `active`. A khatma stays `active` only from the last
reader's finish tap until the next distribution flips it to `completed`. On the
last 22 completed khatmas that window ran from 5 minutes to 23 hours, and the
reciter was not the last reader in 10 of them, so they had no reason to open the
app inside it.

Fix:

- Rule moves to `src/domain` (pure): a khatma owes its reciter the du'a when it
  is active, fully read, and its assignments have really loaded; or when it is
  `completed` and `completedAt` is within the last 7 days.
- The acknowledgement stays per device (`khatma.du3aAck.{id}`).
- Second bug: an assignments listener that has not answered yet reads as "no
  pending chunk", so a drained pool flashed the screen early and an early `تم`
  hid the real one for good. Require a ready listener with at least one
  assignment.
- Tests: `tests/app/member-completion.test.tsx`, new domain test.
- Docs: `docs/areas/member-app.md`.

## T2. Du'a button in the reader bar (Claude)

- A round icon button beside the page indicator in `ReaderNav` (assigned reader
  and Quran Wird reader). Opens a dialog with the du'a text from admin Settings.
- Keep the bar uncrowded: prev/next become compact, the icon sits in the centre
  cluster with an accessible name.
- Tests: `member-reader`. Docs: `member-app.md`, `quran-data.md`.

## T3. Book-edge effect (Claude)

- A page frame around `QuranPageContent`: stacked page edges on the outer side,
  a soft spine shadow on the inner side, driven by page parity.
- All three Quran readers. Reduced-motion and dark mode safe. No layout shift.
- Tests: parity helper in `readerPaging` plus a render test.

## T4. Tafsir dataset (Codex)

- `scripts/build-tafsir-data.ts`: fetch from QuranEnc per surah, write per-page
  JSON under `public/quran/tafsir/`, plus an index with edition title, version,
  and attribution. Text is stored unchanged (QuranEnc terms).
- Loader in `src/content/quran/tafsir.ts`, mirroring `loader.ts`.
- Dataset tests: every ayah of all 604 pages is covered.
- Service worker: files ride the existing cache-first `quran/` route, so a URL's
  bytes must never change; the version lives in the path.

## T5. Long-press verse sheet (Codex)

- Press and hold an ayah in any Quran reader opens a sheet. A tab bar at the top
  holds `التفسير` today and is built for more tabs later (translation, asbab
  al-nuzul).
- The tafsir tab shows the ayah, its tafsir, and its word meanings, with
  previous/next ayah, a copy action, and the source line.
- Must not break tap-to-recite, scrolling, or the recitation highlight.

## T7. UI/UX audit (Claude)

Findings and proposals are reported to the user in chat; nothing in T8 is built
until they choose.

## T8. Audit items the user picked (2026-12-24)

The user chose "quick wins + showpieces". Numbers are the audit's.

| ID  | Item                                                  | Owner  | Status |
| --- | ----------------------------------------------------- | ------ | ------ |
| P1a | 7: khatma and Wird landing hero rebuild               | Codex  | done   |
| P1b | 9: read stays emerald, finish becomes gold            | Codex  | done   |
| P1c | 10: personal page, reading first and account last     | Codex  | done   |
| P1d | 8: rounded icons instead of text glyphs               | Codex  | done   |
| P2a | 4: count-up numbers, ring draw, bars fill             | Codex  | done   |
| P2b | 5: skeleton placeholders and a soft screen fade       | Codex  | done   |
| P2c | Three drawn du'a icon candidates (not wired)          | Codex  | done   |
| C1  | 6: mushaf running head (surah, juz) and page folio    | Claude | done   |
| C2  | 1: swipe page turn with a slide                       | Claude | done   |
| C3  | 3: khatma completion screen                           | Claude | done   |
| C4  | Du'a button shows 🤲 until the user picks an icon     | Claude | done   |
| C5  | Merge P2, wire the page skeleton, fix review findings | Claude | done   |

Review findings on Codex's screens, all fixed by Claude (b4abb40, a57183c):
long unbroken series names clipped in the landing hero, the pending card and
the list cards; a leading notice banner sat on the hero's bottom edge.

Left for the user: pick the du'a icon (🤲 is wired; `dua-icons/dua-1.svg` to
`dua-3.svg` are Codex's candidates, its own pick is 1, Claude's is 3).
