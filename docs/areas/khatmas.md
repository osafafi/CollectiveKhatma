# Khatmas brick

Owns: khatma and Wird series, create/edit, scope, members, capacities, image,
reciter, archive/completion, and history.

Start files:

- List/create route: `src/app/admin/pages/KhatmasPage.tsx`
- List/create parts: `src/app/admin/khatmas/`
- Detail: `src/app/admin/pages/KhatmaPage.tsx`, `src/app/admin/khatma/`
- Rules: `src/domain/types.ts`, `src/domain/assignment.ts`, `src/domain/series.ts`,
  `src/domain/khatmaSummary.ts` (pages, participants, rounds and days of one
  khatma, for the member completion screen)
- Wird admin UI: `src/app/admin/wird/`
- Writes: `src/app/operations` -> `src/data/khatmas.ts` or `src/data/wirds.ts`

Flow: admin draft -> operation -> data -> Firestore -> store -> admin/member cards.

Also hits: distribution, member landing, artwork catalog, Firestore rules.

Tests: `admin-khatmas`, `admin-khatma`, `admin-draft-stability`,
`admin-integration`, domain assignment/rotation/progress.

Hard rules:

- Every newly created khatma and automatic rollover covers the complete Quran:
  full scope, 604 pages, and an initial pool of pages 1–604. The legacy
  `range`/`surahs` scope variants remain readable so existing data does not
  break, but the create UI, data adapter, and Firestore writes require full
  Quran khatmas.
- A legacy document with no `kind` is an ordinary khatma. A new Wird stores
  `kind: 'wird'` in the same `khatmas` collection so existing subscriptions and
  routes remain compatible, but it never enters distribution or rollover.
- A Wird is a numbered, indefinite series assigned to exactly one current member.
  Its mutually exclusive scope is one or more Surahs, any combination of Juz,
  or a nonblank custom du'a. Quran scopes persist the resolved, de-duplicated
  page snapshot in `remainingPages`; those pages are not a consumable pool.
- Wird content and its current member are editable. Changes affect future daily
  completions only. Reassigned member ids move to `pastMemberIds`, keeping their
  existing statistics and completion history readable.
- Wirds stay active until the admin archives or deletes them. An archived Wird
  can be reactivated. `completionCount`/`roundCount` count accepted daily
  completions; a Wird never auto-completes when its selected pages are read.
- The khatma image catalog is shared by both types. `wird-dawn.svg` and
  `wird-moon.svg` are the initial replaceable Wird-oriented choices.
- Wird uses a separate blue theme across admin/member cards, headers, badges,
  history icons, and page tiles. Light mode pairs a pale blue tint with deep blue
  ink; dark mode uses a muted blue surface with sky-blue accents. Ordinary khatma
  accents and achievement gold retain their existing colors.
- Every member has additive `{ pages, surahs, juz }` capacity, where `surahs`
  selects one Surah id and `juz` selects one Juz number (`1..30`; `0` means none).
- On an active khatma's detail page, Surah capacity menus offer only Surahs whose
  complete page unit is still in that khatma's unread, unassigned pool.
- Active khatma member lists show enabled participants first, then only disabled
  participants who belong to that khatma. Disabled participants stay visible with
  struck-through names and an activation action. Disabled roster people outside
  the khatma are not listed. The add-member form follows all participant rows and
  is visually separated from them.
- Every active-khatma participant row exposes the member's global
  `احتفظ بصفحاتي` switch, using the same roster preference as the member's
  personal page.
- An active khatma with unread pool pages exposes a confirmed admin action that
  assigns the entire remaining pool to one current participant. The participant
  select defaults to the admin roster id and remembers later choices in
  `khatma.admin.remainderAssigneeId`.
- Khatmas never keep roster ids that no longer resolve. After complete roster and
  khatma snapshots load, the admin app automatically removes legacy ghost members
  from every khatma, returning their non-released pages and deleting their
  capacity and assignment. Removing the designated reciter selects the first
  remaining member or clears the reciter when the khatma becomes empty.
- Automatic rollover excludes the latest khatma's designated reciter in that
  series when another participant is available, including after manual reciter
  changes. Among alternatives, global least-used/longest-ago rotation still applies.
  A sole participant may repeat. The transaction recomputes the designation before
  creating the rollover and rejects a stale preview.
- Completed khatmas stay for series history.
- The admin Khatmas list shows all active rounds. For a series with no active
  round, it shows only the latest completed round as the history entry point.
- Khatmas and daily Wirds have separate, independently collapsible sections.
  Both start open and show their entry counts when collapsed. An active khatma
  row shows its round, how many readers are still waiting and a thin progress
  bar; a Wird row shows its completed-day count. See `docs/areas/admin-app.md`
  for the row layout.
- One create button opens the shared form in a dialog (full screen on phones)
  with the actions pinned at the bottom. The selected type sets the title and
  submit label. Choosing Wird applies the blue Wird palette. Members are picked
  from avatar rows with a select-all and a count of the chosen.
- N and N+1 may both be active during rollover.
- Image is a filename from `public/khatma-images/`; missing means placeholder.

Update this doc when khatma/Wird shape, create/detail flow, or lifecycle changes.
