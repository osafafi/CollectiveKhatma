# Member app brick

Owns: identity gate, khatma/Wird list and landing, assigned pages, daily Wird,
finish, completion, settings, and member-to-admin feedback submission.

Start files:

- Entry/routes: `src/app/entries/member.tsx`, `src/app/member/MemberApp.tsx`
- Khatma UI: `src/app/member/KhatmasListPage.tsx`, `KhatmaLandingPage.tsx`,
  `src/app/member/khatma/`
- Wird UI: `src/app/member/wird/`
- Reader: `src/app/member/reader/`
- Recitation: `src/app/member/recitation/` (engine, provider, Settings card)
- Completion: `src/app/member/MemberCompletionInterrupt.tsx` (who owes the
  du'a), `KhatmaCompletionScreen.tsx` (what they see)
- Feedback form: `src/app/member/MemberFeedbackSection.tsx`
- Persistence: `src/app/persistence/browserPersistence.ts`

Reads: store selectors. Writes: `useWriteOperation`. Never import `data`.

Tests: `member-identity`, `member-khatma-routes`, `member-reader`,
`member-completion`, `member-personal-settings`, `member-integration`,
`member-offline`, `finish-queue`, `recitation-engine`,
`member-recitation-settings`, `member-recitation`, `recitation-playlist`,
`recitation-bridges`, `page-swipe`, `service-worker-registration`,
`app-update`, `app-update-card`, domain `khatma-summary`.

Hard rules:

- `src/app/entries/member.tsx` registers the offline service worker on window
  load, via plain `navigator.serviceWorker` rather than `virtual:pwa-register`,
  so `workbox-window` stays out of the member bundle. Registration is a
  no-op in development and tests. See `docs/areas/operations.md` for what the
  worker precaches.
- The same entry starts the background mushaf sweep. It is a no-op until a
  worker controls the page, so it never runs on a first visit, in development,
  or in tests, and it stands down for Data Saver and while offline. The
  assigned reader pushes the member's own chunk to the front of it.
- Assigned and Quran Wird readers also warm both tafsir editions for their own
  page list in separate idle batches under the same worker, network and Data
  Saver conditions. Free browse loads them on demand. A failed load can be
  retried from the sheet without reloading the mushaf.
- In all three mushaf readers, hold an ayah for 450 ms to open its tafsir,
  available word meanings and edition credits. Scrolling, movement over 10 px,
  release or cancellation aborts the hold. A completed hold consumes the tap
  so playback continues. Previous and next stay on the displayed page. Copy
  includes the ayah and its surah and verse reference. Dismissing the inline
  hint or opening the sheet stores `khatma.ayahInsightSeen` on this device.
- `MemberShell` renders the offline banner above the shell frame rather than
  inside the content column, because routed heroes cancel that column's padding
  to bleed to the top edge and would ride up over it. `useOnlineStatus` owns the
  signal (`navigator.onLine` plus the `online`/`offline` events) and the same
  hook drives the gate and the assigned reader.
- Offline the app runs on Firestore's persistent cache, so the roster, khatmas,
  and assignments are last-known rather than absent. An empty cache arrives as a
  ready-but-empty snapshot (see `docs/areas/operations.md`), so the identity gate
  and the assigned reader key their offline dead end on having nothing to show,
  not on listener status: the gate says nothing is saved on this device instead
  of "no members yet", and the assigned reader says it could not load your pages
  instead of claiming none are due. Online, an empty roster or khatma list is
  still reported as the real answer it is, and a failed khatma subscription
  reads as could-not-load rather than spinning.
- Persistent member listeners subscribe only to the selected member's active
  khatmas and active Wird completion logs. While the personal route is mounted,
  it additionally retains that
  member's completed-khatma assignment histories for read-only insights, then
  releases those historical listeners when the route unmounts. It likewise
  retains current and archived Wird logs involving the current or a past assignee.
- Active Wirds appear beside khatmas on blue cards with a blue daily Wird badge.
  A Quran Wird uses the assigned Quran reader over its fixed Surah/Juz page set;
  a custom-du'a Wird uses a text-reading view. Both expose
  `أتممت وردي اليومي` and the same rotating daily-du'a popup as khatma finishes.
- A Wird is available once per local calendar day and becomes available again
  automatically at local midnight, including in a tab left open overnight.
  Missed days create no backlog or warning. A paused member cannot open or
  complete the Wird until re-enabled, and it is not listed as pending. The
  finish button's own success state is keyed to the local day, so an open tab
  offers the new day's button after midnight.
- Wird completion uses the durable finish queue. The queue captures the local
  date, tap timestamp, content kind, and exact page snapshot so an offline finish
  credits what the member actually read even if the admin edits the Wird before
  replay. Completion is idempotent per member/Wird/date.
- The home (`KhatmasListPage`, `home/`) is a "today" screen. `useMemberToday`
  orders the member's series with pending reading first. The hero carries
  pills that say what waits (pages, Wird) or that today is done
  (`TodaySummary`). The first pending series is a featured card with the
  bookmark ribbon, one bead per page read so far, the group's progress and the
  read button, which pulses twice on arrival; the rest are compact rows with
  one state line each (`TodayCards`). A series with two open khatmas still
  targets the one with pending pages, else the newest.
- The identity gate is a hero plus one tappable list (avatar, name, chevron).
  From nine members on it offers a search box. Each row's accessible name is
  the member's name alone.
- The personal page lists waiting reading as flat cards under a heading, not a
  card inside a card; the Wird entry and its page tiles are blue.
- The khatmas list shows two card placeholders until its first snapshot, then
  shows the empty message only for a loaded list without active entries.
  Landing loading feedback shows a hero and two cards. Both keep the loading
  message in a status region. Stored entries render immediately. Personal
  insights render from available snapshots and update as history arrives.
- Member screen entry uses opacity and a short upward translation over
  `motion.base`. Only the route name keys the content inside the shell, so
  page turns keep the reader mounted and the offline banner and navigation
  stay still. The settings disclosure state lives above that key.
- Member tabs, right to left: khatmas, personal, settings, then the free-browse
  mushaf at the far left (bottom of the desktop rail). The mushaf tab is tinted
  gold (`tone: 'gold'`) even while idle, so a member reading their pages does
  not land in it by accident or miss that they did.
- The assigned reader opens on the page its link names
  (`#/khatma/{id}/read/{page}`), else on the page this member last had open in
  that khatma on this device, else on the first page — each only while that page
  is still assigned, so a redistribution that drops it opens the first page.
  Each page turn replaces (never pushes) the hash with the open page and saves
  it under `khatma.assignedReaderPage.${khatmaId}.${memberId}`, so a tab switch,
  a reload, or a closed app comes back to it. A finished round — recorded,
  finished on this screen, or queued offline — ignores and clears the saved page.
- Moving on from a page — the next button, or recitation turning the page —
  marks it read on this device (`khatma.assignedReaderRead.${khatmaId}.${memberId}`,
  a JSON page list kept to the current page set); going back marks nothing.
  The Quran Wird reader does the same under the Wird's id. Finishing in the
  reader clears both keys with the saved page. `useReadingPlace` turns them into
  a `ReadingPlace` (`src/domain/readingPlace.ts`): read pages and the last open
  page, each only while still assigned, and the page to resume. Every page-tile
  set and resume button reads it; a finished round or Wird day, or a paused
  member, has none.
- Reader position survives unrelated live snapshots. A new round or a
  redistribution remounts the reader, which reopens by the rule above.
- Gold page tiles on the khatma landing card and on each personal-page entry are
  links that open the assigned reader on that page. With a reading place, pages
  turned past are greyed out with a check (`، قرأتها` in the link name) and the
  last open page carries a thick border (`، توقفت هنا`), even if it was read
  before, so members never have to remember where they stopped.
- Once a member has started on this device, `ReadPagesButton` reads
  `تابع القراءة من صفحة N` and links to that page: in place of `اقرأ صفحاتي`
  on the khatma landing and the Quran Wird landing, and as an extra action
  below the card link on each khatmas-list card (the first screen on reopening
  the app) and each personal-page entry.
- Finishing a round goes through `useFinishRound`, never
  `useWriteOperation('markRoundDone')` directly. A transaction cannot run
  offline (see `docs/areas/operations.md`), so the tap is kept on the device and
  replayed when the connection returns — on the `online` event, on the tab
  becoming visible, and on a slow timer while anything is queued, because
  `online` does not fire when the browser never noticed the drop. Until it
  lands the member sees `queuedFinish`, deliberately not the success banner:
  nothing has reached the group yet. A tap whose pages were released while the
  member was away is dropped rather than retried. Replay uses the saved tap time
  and credits pending rounds through the one the member tapped.
- Released chunk cannot be marked done.
- Both completion buttons use `useFinishWithDailyDua`, which delegates to
  `useFinishRound`. An accepted or locally queued tap opens `DailyDuaProvider`'s
  gradient, scrollable `دعاء اليوم` dialog with one `تم` button and a fade in/out
  (reduced-motion aware). Failures and background replay do not open it.
- The daily prayer is independent of du3a2 al-khatma. Its provider sits above
  `MemberCompletionInterrupt`, so the final reader still sees it when the khatma
  screen replaces the reader. Dismissal does not acknowledge khatma completion.
- Daily selection uses the earliest valid assignment date among all chunks in
  that khatma-local round, including released history, so later adjustments and
  different completion days/timezones agree. Accumulated pages use the latest
  pending round. Calendar days advance a looping index from 2026-09-07; rounds
  on the same date share a prayer. Admin saves apply immediately to future taps;
  the open popup retains the text captured by its tap. The list comes only from
  Firestore (or its persistent offline cache); missing, invalid, or empty content
  disables the daily dialog. No daily prayer text is bundled with the app.
- Completion interrupts only the designated duaa reader and hides their normal
  nav until acknowledged. Other members, and khatmas without a designated reader,
  do not show the completion popup. The separate daily prayer is unchanged.
- The rule is `owesKhatmaDua` (`src/domain/khatmaDua.ts`). An active khatma owes
  the du'a once its pool is empty and no chunk is pending, judged only from an
  assignments snapshot that has arrived and is not empty. A khatma already
  flipped to `completed` (the next distribution does that, often minutes after
  the last page is read) keeps owing it for 7 days after `completedAt`, provided
  its pool is empty; an early admin close with pages left never asks. The
  acknowledgement stays per device, so a second device asks again.
- The screen (`KhatmaCompletionScreen`) names the khatma and its completion date
  because it can open days later. Its hero sets the series artwork in an
  eight-pointed star and states three figures read off the khatma document by
  `khatmaSummary` (`src/domain/khatmaSummary.ts`): pages, participants, and days
  from creation to closing. A khatma that is fully read but not closed yet has
  no length, so its third figure is its round count. Nothing is estimated; the
  figures count up with the shared `CountUp`. Below,
  the du'a sits in a gold double frame headed `دعاء ختم القرآن`, with a line
  telling the member they are this khatma's reciter, then the single `تم`
  button.
- Other members' warning levels are never shown.
- Feedback is trimmed, must contain 10–500 characters, and creates a fresh unread
  document with the selected member id and current name on every submission.
- Keys: `khatma.memberId`, `khatma.readingScale`, `khatma.lastReadPage` (browse
  reader), `khatma.assignedReaderPage.${khatmaId}.${memberId}` (assigned reader),
  `khatma.assignedReaderRead.${khatmaId}.${memberId}` (pages turned past there),
  `khatma.themeMode` (shared with the admin entry), `khatma.qari` (recitation
  voice, this device only), `khatma.verseOverlap` (per-voice overlap in ms, a
  JSON map of tuned voices only), `khatma.du3aAck.${khatmaId}`,
  `khatma.pendingFinishes` (the offline finish queue, owned by
  `src/app/operations/finishQueue.ts` rather than by `browserPersistence`).
- `SeriesLandingHero` gives khatmas and Wirds a compact emerald or blue hero.
  A round right-arrow link returns to the list. The numbered title beside
  the artwork uses at most two lines, with round or Wird details below.
  The round card pairs equal-size emerald reading and blue finish actions
  and wears the bookmark ribbon (gold once the round is done). The finish
  button has a 2px gold border on both the card and the assigned reader.
  The Wird card wears a blue ribbon; its card and reader use the same blue,
  gold-edged finish button.
- `MemberHero` greets members on the list and personal page and shows the
  Settings title with the member name. The khatmas list shows a read-only
  "previous" disclosure of completed khatmas the member took part in. It is
  collapsed by default so active and completed khatmas cannot read as one list;
  its rows are not links and show the series artwork, numbered series title,
  completion date, and duaa reader.
- The personal page groups every pending assignment from the selected member's
  active khatmas into its own linked gradient card. Each entry shows khatma
  artwork, the numbered series title, and the assigned page count, and opens
  that khatma's assigned reader where the member left off; its page tiles sit
  below the card link, never inside it. An empty message replaces the list when
  every current chunk is done.
- The personal page shows pending reading first, then totals and insights.
  The final `حسابي` card groups identity switching, pause or resume and
  the `احتفظ بصفحاتي` switch.
  While enabled it shows an orange accumulation warning, and unread rounds are
  combined into one pending card and one assigned-reader page set. Finishing
  that accumulated set switches the preference off automatically.
- The personal coverage card renders its 604 circles by juz only while open.
  Hollow means never read, tinted means read before, and solid marks the current
  personal khatma (`completedPages`). Digits count completed khatma chunks and
  Quran Wird logs per page, at least `coverageCycles` plus one for current pages
  when history is incomplete. The set starts again once it holds all 604 pages
  (`src/domain/coverageCycle.ts`, rule in `docs/areas/distribution.md`); a
  stored set that is still full shows as one more finished personal khatma and
  an empty current one. Its plum colours are `theme.custom.coverage*`, kept
  apart from the emerald and gold of the collective grid.
- The personal page's Quran summary (`PersonalReadingInsights`) mirrors the
  reference donut layout and keeps its four gradient statistic tiles inside
  the same completion card. The page number, ring percentage and four tile
  totals count up together on entry. It derives every value from existing
  snapshots, with no persisted counters. Lifetime pages read count every credited page, repeats
  included, and never fall below what the roster proves: 604 pages for each
  finished personal khatma plus the pages of the current one (which also covers
  khatmas that no longer list the member). Full khatmas =
  lifetime pages ÷ 604, rounded down, shown as the counter at the title row's
  far end. The ring and big number show progress toward the next khatma (rounded
  down, so 603 pages never reads 100%). The top-reader percentage ranks the
  roster by finished personal khatmas first, then by the different pages of the
  current one (`coverageRank`). The tiles show completed group khatmas still
  listing the member, pages completed in the current local calendar month, and
  the current round streak (`جولات متتالية أنجزتها`, rule `roundLedger` /
  `roundStreak` in `src/domain/readingStreak.ts`). The streak counts khatma
  rounds finished in a row and follows rounds, not the calendar: a day without
  a round, a round stamped after midnight, or two rounds on one date never break
  it. It breaks only when the member held a round's pages more than 3 days past
  its assigned date: the round was finished after that, is still unread after
  that (judged against the viewer's local today), or had its unread pages
  released after that. Pages released within the 3 days (or by a release with
  no saved time), empty rounds, a held round still within the grace, and a pause
  add nothing and break nothing. A break outweighs
  other rounds of its date. The tile's caption names the assigned date the
  current streak began (`بدأ في`) or, at zero, the round that broke it
  (`انقطع عند جولة`), and a line under the tiles states the 3-day rule.
  Monthly khatma pages use the finish timestamp.
- Quran Wird pages count on every daily completion, including rereads, toward
  lifetime/monthly pages, full-khatma equivalents, shields, and accomplishments.
  Custom-du'a completions add zero pages. Wirds use their saved local calendar
  day for monthly statistics and do not affect the round streak. The fourth
  statistic tile shows total completed Wird days.
- Achievement shields (`KhatmaShields.tsx`, rule `khatmaShieldProgress`): bronze
  at 1 full khatma, silver at 5, gold at 10. The track between shields fills
  with partial khatmas; the line below names the next shield and the whole
  khatmas left. Earned shields glint periodically (reduced motion: none).
- Settings order: appearance (light/dark toggle, the ONLY toggle location
  together with admin Settings) → reading size → recitation voice → avatar →
  app install → app update → feedback. The update card
  (`install/AppUpdateCard.tsx`) shows the app's version time in the member's own
  clock and a button that fetches the latest app by hand without touching the
  member's name, settings or downloaded mushaf (see `operations`, "manual way
  out"). The install card invokes Chromium's retained native install prompt
  when available; otherwise it detects iOS/Android and Safari, Chrome, Samsung
  Internet, Firefox, or Edge to show matching home-screen steps. It is hidden
  while the app runs in standalone mode.
- Recitation runs on one engine (`recitationEngine.ts`) provided above every
  member route by `RecitationProvider`, which also hoists the voice preference
  and renders the only failure UI: one dialog saying recitation is not
  available on this device or connection. Offline, a host error, a
  non-audio response, no playback within 7s on every host, or a 12s mid-play
  stall all end there — never a crash, never a technical message — because
  some members' bundles reach only certain apps while `navigator.onLine` stays
  true. Closing it leaves the ayah paused if anything had played, else idle.
- The engine reaches `audio.play()` synchronously from the tap (iOS unlock)
  and reuses two lazily created channels. Ayat are joined with a short tail
  overlap: the voice's overlap (default 200ms, tunable 0–600ms in Settings,
  where 0 turns it off) before an ayah ends, the next one
  starts on the other channel with a 40ms fade-in while the outgoing tail fades
  out — only the quiet tail overlaps, never two ayat's words. When the next
  item is not known in time it falls back to waiting for `ended`. Pausing,
  skipping, or stopping cuts a fading tail. Fades ramp `element.volume`; on iOS,
  where volume is read-only, channels route through one Web Audio context
  (`crossOrigin="anonymous"`, which both hosts allow) and a mixer interruption
  holds the ayah paused. Elsewhere `crossOrigin` is never set. The primary host
  is tried first; once the mirror answers, it is preferred for the rest of the
  session. The next ayah is prefetched into an in-memory blob (skipped
  under Data Saver, `audio/*` responses only) and released after use. Nothing
  is persisted.
- Every Quran reader (assigned, Quran Wird, free browse) shows a floating
  play button at the top-left of the reading area (`RecitationDock`), away from
  the page nav and the tab bar where it used to catch taps meant for the next
  page; a du'a Wird has none. All three hang it under the bar that stays at
  the top of the screen (the `below` slot of `StickyReaderHeader` in the
  assigned and Wird readers, of `StickyChrome` in the browse reader), so it
  takes no room in the flow. The long-press hint beside it steps aside while
  the dock is open as a bar. Play
  starts at the top of the visible page and opens the bar (verse, voice,
  previous/play-pause/next, close). Assigned and Wird readers play through the
  rest of their page list, walked by index; the browse reader stops after the
  last ayah of the surah it started in, even mid-page. A basmala item plays
  before every surah start the mushaf shows a bismillah line for.
- `useReaderRecitation` keeps reader and audio on one page: audio reaching
  another page turns the reader there (assigned/Wird via their own `go`,
  replacing the hash; browse replaces too and still saves the last-read page,
  so a long listen leaves Back one step out). A page turn the audio did not
  make is the member's: playing audio restarts at the top of that page, paused
  audio is forgotten. Leaving the reader, or any keyed remount of it (new round,
  redistribution, the Wird's midnight key), stops playback.
- Previous restarts the current ayah after 2s, else steps back one item; next
  on the last item ends the session. Both always play.
- The recited ayah (or bismillah line, during a basmala) glows gold and the
  glow crossfades to the next one. While the bar is open, tapping an ayah
  restarts the recitation there (a surah's first ayah starts from its basmala);
  a tap that ends a text selection is ignored. The reader scrolls the recited
  ayah to the centre when it leaves the comfortable part of the viewport (below
  the dock, above the tab bar), but
  not within 4s of the member scrolling by wheel, touch, or scroll keys.
- While a reader recites and the page is visible, `RecitationProvider` holds a
  Screen Wake Lock (requested again when the member returns), and mirrors the
  session onto the OS media controls: verse and voice as metadata, play,
  pause, next, previous; seek actions cleared so iOS shows verse buttons. Both
  are best effort and silent where unsupported. Playback is foreground-first:
  if the OS pauses it, the reader shows the same ayah paused and one tap
  resumes.
- The Settings recitation card lists the 17 voices as radios in Arabic
  alphabetical order of their names; tapping one saves it immediately
  (Alafasy until then). Each row previews Ayat al-Kursi; one
  preview plays at a time and it stops when the card closes or Settings
  unmounts. A collapsed `إعدادات متقدمة` subsection tunes the chosen voice's
  overlap between ayat (25ms steps, reset to the 200ms default), and its test
  plays Al-Fatiha 1–4 with that value so three transitions can be heard; moving
  the slider retunes a playing test at once. Readers start each session with
  the voice's tuned value.
- Reader chrome is the slim gradient hero; group progress opens and series
  history collapses by default on the khatma landing (local state). Inside
  group progress, pending readers have their own collapsed, count-labelled
  disclosure whose avatar/name rows open in a two-column grid. The current
  pages, group progress, history, and pending-reader headers use matching
  semantic icons.
- Below the current-round card (or the paused note), the khatma landing has a
  collapsed-by-default `صفحاتي في هذه الختمة` card (`MyPagesCard`) whenever the
  member has an assignment there. Its summary chip totals the pages they
  completed in this khatma; inside, one row per completed round shows the round
  and its exact page ranges, newest first. It derives from `completedReadingLog`
  over the member's own live assignment, so pending pages, released (recalled)
  chunks, and done marks an admin cleared never appear.
- Assigned-reader navigation follows RTL book direction: previous is on the
  right, next is on the left, and both enabled actions share the primary style.
- Between those two buttons, beside the page indicator, the assigned reader and
  the Quran Wird reader show one round du'a button (`KhatmaDuaButton`, the
  `dua-hands` glyph, named `دعاء ختم القرآن`). It opens the admin's du'a of khatm
  al-Quran from Settings (the starter text when none is saved) in the shared
  `DuaDialog`, for members who read it after every round. It records nothing:
  no finish, no acknowledgement. The free-browse reader has no such button. The
  bar's centre holds the indicator and at most that one icon.
- Every Quran page in the three readers sits in a `MushafPageFrame` that shows
  which side of the open mushaf it is: odd pages are right-hand pages with the
  stacked page edges on the right and the spine shade on the left, even pages
  mirror that. The stack has 1 to 6 hairlines (`pageEdgeLines`): under a
  right-hand page lie the leaves already turned, under a left-hand page the
  leaves still to come, so the right stack thickens and the left one thins as
  the reading advances. Decoration only: hidden from assistive tech, no pointer
  events.
- Every Quran page opens with a running head, as a printed mushaf does: the
  page's earliest surah in a gold cartouche on the right and its juz on the
  left (`PageRunningHead`), and closes on its page number between two hairlines
  (`PageFolio`). The head is as tall as the floating play button, which rests
  over its left end. On a shared boundary page, the later surah keeps its
  in-page heading.
- The assigned and Wird readers keep their header at the top of the screen
  while the page scrolls under it (`StickyReaderHeader`, also around the du'a
  Wird's text), as the browse reader's bar always did. The header publishes
  its height on the document as `--reader-head` (rounded down, removed when
  the reader closes). In those two readers the running head stays in view too
  (`stickyHead` on `QuranPageContent`): it sticks just under the header on the
  paper colour, with a short fade below it. The browse reader's bar already
  names the surah and the juz, so its running head scrolls away with the page.
- Du'a text a member reads (the Wird's own du'a on its landing page and in its
  reader, the du'a of khatm, the daily du'a) is drawn by `DuaText`: a plain
  `.quran-text` paragraph, so it follows the reading size from Settings. Do not
  wrap it in a `Typography`, whose own font size overrides that class.
- A sideways swipe turns the page in all three readers (`usePageSwipe`, touch
  and pen only). The next page lies to the left, so dragging the
  page rightward brings it in and dragging leftward goes back. The frame holds
  a strip (`[data-page-track]`) with the open page and, once a first touch has
  landed, its two neighbours (`nextPage`, `prevPage`) drawn beside it, inert
  and hidden from assistive technology. Across the spine, the strip slides
  with the finger and `PageGutter` fills the gap. At the outer edge, next
  from a left-hand page or previous from a right-hand page, `mushafSide`
  selects a paper turn: the strip stays still and the sheet folds over on a
  diagonal crease. `pageFold.ts` holds the geometry, pure and tested on its
  own (`foldCrease`, `foldLayers`). The crease crosses the finger's row as far in
  as the finger has travelled. It leans about 20 degrees so the corner nearer
  to where the finger landed leads, the finger's own path steers the lean (up
  to 32 degrees), and it straightens as it reaches the spine. It opens from
  nothing, hinged on a point of the outer edge, and only reads the part of the
  page that is on screen. A fold never redraws a page: no clip path, no
  filter, no custom property changes while the finger moves. The first version
  clipped both pages and repainted them every frame; it flickered on Android
  phones and did not show on iPhones. The open page stays as it is. Two boxes are laid along the
  crease, one on each side: the neighbour's `FoldWindow` over the uncovered
  side, holding that page on a stage that undoes the window's turn, and
  `PageFold` over the side the sheet still covers, holding the paper back of
  the sheet mirrored across the crease. `layOutFold` sizes them once when the
  fold begins; `drawFold` in `usePageSwipe.ts` then sets four `matrix()`
  transforms and the opacity of the shading on the layers themselves (every
  such layer carries `data-fold-part`, and `clearFold` wipes their inline
  styles). The layers are laid out left to right (`dir="ltr"`) and placed in
  physical pixels, so the right-to-left stylesheet transform leaves them
  alone; going back from a right-hand page is the mirror (`foldLayers`'
  `mirrored`). A frame without those layers slides instead. After release the
  fold is redrawn frame by frame (`requestAnimationFrame`), since its lean
  changes on the way. On release, a drag
  past about a quarter of the page width (110px at most) or a quick flick
  completes the move. A shorter, slower drag lays the page back down.
  In a slide the neighbours wait a gutter (`PAGE_GAP_PX`) away from the open
  page, so two pages never touch text to text; on the spine side the gutter
  shows the fold of the book (`PageGutter`, shaded with `pageSpineShade`).
  Where the reader has no page that way the strip barely gives. The neighbour
  is drawn where the new page's top will be, and the frame resets the strip
  and scrolls to the top in the same commit that shows the new page, so the
  hand-over does not jump. `useQuranPage` remembers the last pages it loaded,
  so the page that slid in costs no loading frame. A vertical drag stays a
  scroll, pinch zoom stays the browser's, and the press-and-hold verse sheet
  is unaffected (a hold cancels once the finger moves). With reduced motion
  or without `matchMedia` the turn is immediate. A page turned by a button or by the recitation still
  slides in from the side it lies on; in the assigned and Wird readers that
  side follows the position in the chunk, since a chunk can wrap from page
  604 to page 1.
- The previous and next buttons carry rounded chevron icons that point the way
  the page moves, not text glyphs, so their names are just `السابقة` and
  `التالية`.
- The free-browse reader keeps its surah and juz selects synchronized with the
  displayed page, including during previous/next navigation.
- The assigned reader opens with a compact grid header: the daily-pages title
  sits above the member avatar and name in the center, khatma artwork sits above
  the numbered series title at the left, and the right page-total tile matches
  the artwork height.

Update this doc when member routes, subscriptions, reader, finish, or persistence changes.
