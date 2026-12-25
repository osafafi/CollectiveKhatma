# Admin app brick

Owns: dashboard, roster, khatma list/detail, settings, admin navigation, and the
member feedback inbox.

Start files:

- Entry/routes: `src/app/entries/admin.tsx`, `src/app/admin/AdminApp.tsx`
- Pages: `src/app/admin/pages/`
- Feature parts: `src/app/admin/khatma/`, `src/app/admin/khatmas/`
- Feedback inbox: `src/app/admin/AdminFeedbackInbox.tsx`
- Reads: `src/app/store/`
- Writes: `src/app/operations/`

Flow: route page selects data -> feature component -> operation -> data adapter.

Tests: all `tests/app/admin-*`, routing, operations, store, integration.

Hard rules:

- Feature UI never imports `src/data`.
- Firestore data lives in Redux. Drafts, dialogs, caret, and busy state stay local.
- Drafts survive live snapshots. Reset only after successful submit.
- The dashboard exposes one series-level round-control surface after all active
  N/N+1 khatma blocks. “Prepare next round” and “Adjust current round” open a
  single decision screen with proposed assignments visible immediately; no
  write happens before confirmation.
- The preview stays frozen across live snapshots. Its main surface lists exact
  page ranges, recipients, target khatma, and rollover. Participation,
  per-round page capacity, per-reader target khatma, reliability grade,
  pending-page policy, and skipped-reader details live
  in collapsed optional sections so the common path remains short.
- Home and active detail share the compact series launcher. Preparation is
  outlined while any active round in that series has pending pages and filled
  once all are clear. Detail retains the same legacy history when needed.
  The dialog keeps confirmation in the footer. Proposed rows show avatar,
  recipient, exact ranges and destination. Skipped readers have a counted
  disclosure and the optional adjustment editor starts collapsed.
- An assignment row offers “swap pages with” only when another proposed
  recipient is in the same khatma and has exactly equal loose-page, Surah, and
  Juz capacity settings. The admin swaps whole proposed chunks;
  there is no raw page-ownership editor.
- Same-day starts remain available because distribution dates are informational.
  Rollover is planned automatically and requires an explicit acknowledgment;
  zero-change or stale previews explain why confirmation cannot proceed, and a
  rollover-metadata mismatch is distinguished from a changed live snapshot.
- Busy distribution displays a saving label and blocks double press. Success closes the dialog and is
  announced on the dashboard; failure remains in the dialog for review/retry.
- Round controls wait for active assignments. New-round preparation additionally
  waits for historical assignment listeners only for a series with readers whose
  distribution grade is still missing.
- Home starts with jump controls for distinct waiting readers, active khatmas
  and per-khatma warnings. The warning shortcut targets the first flagged
  khatma. Active daily Wirds have separate blue rows at the end.
- Pending readers are always visible, grouped by active khatma. The waiting
  list and Arabic reminders use the same roundReaderRecords. Held pages
  combine under the latest pending round. Released chunks never appear.
  Share one khatma or all through the native share sheet. Cancellation
  does nothing. Unavailable or failed sharing falls back to clipboard with
  visible feedback. No warnings, scores or notes are shared. Sharing and
  the all-read celebration wait for roster and active assignment snapshots.
- Each series shares one set of planner controls. Each active khatma shows
  progress and reader counts. Completed readers and warnings open from
  count chips and the page map starts collapsed. Completed rows show the
  latest readable round even when older. Both lists include avatar, name,
  actual round and exact page ranges.
- Roster search combines with all, active and paused filters. Each compact
  row shows avatar, name, state and a fixed-width reliability badge at the
  far left. Paused names stay struck through when expanded and the status
  chip describes the row button. Expand to change capacity,
  pause or resume, rename or confirm removal. Add opens an inline form.
  A failed add keeps the draft. Success clears name, note and avatar,
  retaining capacity. The rename dialog follows member ID across snapshots.
- Admin assignment subscriptions cover active khatmas plus open detail. Home
  retains completed-khatma assignment subscriptions only while an active series
  needs a legacy distribution grade. The roster retains completed assignment
  histories and archived Wird logs for its combined grades.
- The khatma detail ends with two collapsed cards: the `سجل القراءة` card
  (`KhatmaReadingLogCard`): one line per completed chunk with member name,
  round, exact page ranges, and the local done time as `DD/MM/YY @ HH:MM AM/PM`
  (an isolated LTR run), newest first. It derives from `completedReadingLog`
  over the live assignments, so released (recalled) chunks and cleared done
  marks disappear; held rounds finished in one tap log one line each with the
  same time. It shows loading until the assignment listener is ready rather than
  an empty log.
  Below it, last on the page, the count-labelled series history card
  (`KhatmaHistoryCard`) lists completed khatmas of the series with completion
  date and dua reciter.
- The feedback listener is retained only by the mounted admin shell. Its header
  badge counts unread messages; the top drawer lists every message and supports
  labelled read/unread, clipboard copy, and confirmed deletion. Drawer height is controlled
  by `ADMIN_FEEDBACK_DRAWER_HEIGHT_PERCENT` (default 70).
- The Khatmas route starts with a shared create action, then shows independently
  collapsible Khatma and Wird lists. The Khatma list hides completed rounds
  already represented by a later or active round, retaining only the last round
  of a fully ended series. Active entries show round, pending reader count
  and progress. Archived Wirds and completed khatmas keep a status label.
- Creation opens a full-screen dialog on phones with a fixed action footer.
  Cancel retains the route draft. The date shows today without overriding the
  default creation timestamp until edited. Scope uses Western digits. Select
  all includes visibly paused members and preserves existing capacity edits.
  The roster and admin member choices (including Wird, reciter, remainder
  and planner participation) use `activeFirst` and `MemberName`. Active members
  precede paused members in stable order. Only the name is struck through.
  Display order does not change bulk selection, default capacities or planning.
  Add-member still excludes paused people.
- Detail keeps metadata and Wird editing collapsed. The shared Wird picker
  searches Surahs by name or number and Juz by number. Selected chips stay
  removable when search closes. Active khatma rows show the latest readable
  round, exact ranges, state and warnings. Expand to manage a member.
- Settings groups reading, appearance and content in that order. Section
  labels, reading scale, prayer editors and daily prayer rows use decorative
  icons alongside their existing labels.
- The shell hero owns the route title as the page `h1` (pages dropped their own
  heading; the khatma detail keeps its series-name `h1`) and hosts the feedback
  bell in its action slot.
- Admin Settings includes the shared appearance (light/dark) card; the choice
  persists in `khatma.themeMode`, shared with the member entry.
- Settings also has a collapsed `DailyDuasEditor` section, separate from the
  khatma prayer editor. It shows the published Firestore list, with compact
  previews, one active text editor, confirmed deletion,
  addition, and an explicit save button outside the scrolling list. Saving an
  empty list disables daily popups. Drafts survive live snapshots and failures;
  transaction conflicts preserve the draft and offer confirmed reload. Publishing
  merges only `dailyDu3as` into global content. See
  [daily dua setup](../daily-duas.md) for persistence and production details.
- Admin URL is obscure, not secure. No auth.

Update this doc when admin route, page ownership, draft, or subscription scope changes.
