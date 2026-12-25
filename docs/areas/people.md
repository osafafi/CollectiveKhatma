# People brick

Owns: roster, identity, name, note, avatar, pause, default pace.

Start files:

- Admin UI: `src/app/admin/pages/RosterPage.tsx`
- Member UI: `src/app/member/MemberIdentity*`, `src/app/member/SettingsPage.tsx`
- Rules: `src/domain/validation.ts`, `src/domain/personAppearance.ts`
- Read/write: `src/app/store/rosterSlice.ts` -> `src/app/operations` -> `src/data/roster.ts`

Flow: screen -> operation -> data -> Firestore -> subscription -> store -> both apps.

Also hits: distribution eligibility, per-khatma capacity defaults, lifetime pages.

Tests: `admin-roster`, `member-identity`, `member-personal-settings`, `validation`,
`person-appearance`, `foundation-behavior`.

Hard rules:

- Normalized names are unique. Note is separate from name.
- A name is writing only. `normalizeName` drops any emoji, and `addPerson` / `updatePerson` in
  `src/data/roster.ts` move an emoji typed into the name to the person's `emoji` field when they have none
  (`splitNameEmoji` in `src/domain/personAppearance.ts`). The avatar is drawn from `emoji` everywhere, so an
  emoji in the name would show twice. The live roster was cleaned this way on 2026-12-25.
- `pagesPerDay` is a default. Actual round amount is khatma capacity.
- Paused person gets no new pages. When a member pauses themselves, every pending
  chunk they hold in an active khatma is released back to its pool in the same
  transaction as the roster flag. An admin pause only changes eligibility and
  leaves existing pages in place.
- Deleting a roster person first removes them from every active or completed
  khatma, returning their non-released assignment pages and clearing their
  capacity, assignment, and reciter references. The roster document is deleted
  only after every khatma cleanup succeeds.
- Active khatma details keep disabled participants at the bottom with
  struck-through names. The admin can re-enable an existing participant without
  changing their capacity. Disabled people outside that khatma are not listed.
- Browser remembers person as `khatma.memberId`. No login. Trust model.
- Admin roster rows show a derived 0–10 reliability grade that includes Wirds.
  The grade uses completed khatma assignments and active and
  archived Wird completions, including those from before reassignment. It gets
  70% from the longest round streak (full credit at 30 rounds; same rule as the
  member's streak tile, see `docs/areas/member-app.md`, khatma rounds only) and
  30% from average completed pages per credited day (full credit at 10
  pages/day). A credited day uses the completed assignment's assigned date or
  the Wird's saved local day. The result is capped and rounded to one decimal.
  The row tooltip shows the longest streak in rounds. Grades below
  5 use a red badge, 5 through 8 use orange, and 8 through 10 use a gold
  badge with a star.
- Roster search uses a placeholder and accessible name alongside the search
  icon. Search combines with all, active and paused filters. Each row shows
  avatar, name, state and a fixed left column for the grade or loading dash.
  Active members appear first, preserving order within each group. A paused
  name stays struck through when expanded. The status chip supplies the
  button’s accessible description for paused members. Expand it for capacity, activation, rename
  and confirmed removal. Khatma detail uses separate expandable rows for
  progress and per-khatma controls, including the global hold preference.

Update this doc when person fields, identity, pause, or avatar flow changes.
