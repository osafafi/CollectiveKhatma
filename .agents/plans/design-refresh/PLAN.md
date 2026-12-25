# Design refresh: "مِشكاة, the living manuscript" (temporary, delete before merging to main)

Branch: `feat/design-refresh`. Two agents: Claude (lead, theme, shared UI, member app, reader) and Codex
(`gpt-6.3-astra`, medium: icon set, admin app). Local emulator only; the live database is not touched.

## The questions, and our answers

**Who is the member?** A woman in a family or friends WhatsApp reading group, any age up to seniors, on a
phone, one-handed, once a day, 2 to 20 pages, often interrupted. What she needs, in order:

1. What do I read today? One glance, across khatmas and Wirds.
2. Let me read it. Resume where I stopped, turn pages like a book.
3. Tell the group I am done. One tap, and feel it landed.
4. How am I doing, how is the group doing?

**Who is the admin?** The organizer, on her phone, a few times a day:

1. Who has not read yet? And nudge them on WhatsApp.
2. Hand out the next round.
3. Is every khatma healthy?
4. Roster and khatma upkeep (rare).

**North star (Codex):** the member understands her remaining reading and resumes it within three seconds;
the organizer sees everyone waiting without opening a single accordion.

## Direction (merged from both proposals)

- Jewel tones on porcelain: drop the yellow-beige cast from the app chrome, keep warm paper for the mushaf
  page only. Deep emerald heroes in both modes; gold stays rare so it means achievement.
- Signatures: the illuminated corner (an oversized eight-point rosette cropped into every hero), the silk
  bookmark ribbon on the reading card, editorial white cards with hairlines, a floating navigation dock.
- Member home becomes "today": greeting hero with what is waiting, one big continue-reading card, the rest
  as compact rows, finished items checked.
- Reader: the page swipe becomes a real page carousel (the neighbouring page is visible while dragging).
- Admin: live summary strip, pending readers first with a share-reminder action, compact series health
  rows, one obvious next-round action.
- Icons: one typed `AppIcon`, about 70 original glyphs, 24 grid, 1.8 stroke, tonal interior, optional
  gradient detail. No `@mui/icons-material`, no inline SVG in feature code.
- Motion: resume bookmark settle, gliding nav pill, drawn gold check on finish, eased live progress.

## Fixed constraints

Fonts unchanged (Tajawal, Amiri Quran, Scheherazade). Western digits. Light and dark. AA contrast is
test-guarded. Color meanings stay (emerald read, gold finish, blue Wird, amber/red warnings). Repo walls
from `AGENTS.md`. No new runtime dependencies. No live Firebase.

## Tasks

| #   | Task                                                              | Owner  | Status  |
| --- | ----------------------------------------------------------------- | ------ | ------- |
| 1   | Before screenshots, demo data, design consult                     | Claude | done    |
| 2   | Icon set `AppIcon` (new files only)                               | Codex  | running |
| 3   | Tokens, theme, global styles, shared components, navigation dock  | Claude | running |
| 4   | Member home, landing, personal, settings, identity gate           | Claude | todo    |
| 5   | Reader chrome and page-swipe carousel                             | Claude | todo    |
| 6   | Admin dashboard, roster, khatmas, detail, settings, planner       | Codex  | todo    |
| 7   | Replace every MUI icon and inline SVG, drop the dependency        | both   | todo    |
| 8   | Docs, tests, `npm run check`, after screenshots, what's-new page  | Claude | todo    |

Log each finished step in `PROGRESS.md` (one line: date-time, who, what).
