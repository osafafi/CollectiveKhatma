# Shared UI brick

Owns: reusable controls, cards, feedback, charts, navigation, icons, MUI RTL theme, copy.

Start files:

- UI: `src/components/`
- Theme: `src/theme/` (`tokens.ts` → `muiTheme.ts` → `globalStyles.ts`)
- Arabic copy: `src/content/strings.ar.ts`
- Icons: `src/components/icons/` (`AppIcon` and its glyph data in `glyphs/`)

Consumers: admin and member apps.

Tests: `tests/components/**`, `tests/theme/**`, then hit feature tests.

Theme contract (redesign):

- `src/theme/tokens.ts` is the single source of style values: light + dark
  `TOKENS` maps, `RADII`, `MOTION`, `cardGradient(mode, strength, angle)`,
  `primaryBtnGradient(mode)`, the gold `goldCardBg` variant, separate blue Wird
  tokens (`wird`/`wirdSoft`/`wirdInk`, `wirdHeroGrad`/`wirdCardBg`, and blue hero
  glow/shimmer),
  the recited-ayah glow stops `ayahGlowTop`/`ayahGlowBottom` with
  `RADII.ayah`, and the per-mode `MEDALS` bronze/silver/gold
  hi/mid/lo stops (`theme.custom.medals`; decorative fills only, so no
  contrast floor). No literal colors/radii/shadows/durations in component code —
  components read `theme.palette` and `theme.custom` only.
- `createKhatmaTheme(mode, { cardStrength?, cardAngle? })` builds the theme per
  mode; there is no theme singleton. `AppThemeProvider` owns the persisted mode
  (`khatma.themeMode`, light default), exposes `useThemeSettings()`
  (app layer), and syncs the `theme-color` meta. Card-gradient params default
  subtle/160° with no user-facing control.
- `retainedGlobalStyles(theme)` is a function of the theme: fonts (UNCHANGED —
  local Amiri Quran/Scheherazade, `--font-ui` Tajawal stack), mode-aware focus
  ring and `color-scheme`, `.quran-text`, `.ayah-marker` (gold Quran-font ayah
  glyph), the redesign keyframes (fadeUp/shimmer/floaty/ringIn/glint, plus the mushaf
  page turn's pageFromNext/pageFromPrev), and a
  `prefers-reduced-motion` kill-switch. `glint` users park the band off-face at
  rest so the kill-switch leaves no band showing.
- The card gradient reaches cards and dialog paper, but never `NestedSurface`,
  ring centers, or the tab bar (those remain pinned solid). Contrast floors are
  theme-test guarded in BOTH modes.

Component recipes:

- `CountUp value={number}` displays a whole number with Western digits. Its
  final text reserves space and is accessible from the first frame. The
  decorative number and `DonutChart` use an ease-out frame loop over
  `motion.base`. The arc uses rotating halves while drawing. `ProgressBar`
  (including `ProgressView`) and `SegmentBar` fill with transforms. Live
  targets continue from current progress. Reduced motion or missing
  `matchMedia` renders final values immediately and disables shimmer and
  screen entry.
- Feedback exports `KhatmaSkeleton` (optional boolean `landing`) and
  `MushafPageSkeleton` (no props). Both expose the shared loading status
  and one decorative sweep. The mushaf placeholder uses 15 lines at the
  reading column's scaled font size and 2.5em line pitch.

- `AppButton roundFinish` uses a blue gradient (`roundFinishGrad`), light
  `heroInk` and a 2px gold border to finish assigned pages or a Wird. Both
  modes guard the label at 4.5:1 and the border against the fill at 3:1.
  Reading stays emerald.
  `AppButton gold` uses the gold gradient (`goldBtnGrad`), dark ink and a soft
  gold shadow for admin completion. Pair either with `hero` for a
  full-width large action. Disabled actions retain their colours at the theme's
  disabled opacity.
- Every icon is an `AppIcon` (`src/components/icons/`): one component, one
  glyph table, no icon package and no inline SVG in components. Glyphs are
  drawn on a 24 grid with a 1.8 outline in the text color, a soft interior
  fill and an optional gradient detail. `tone` colors the fill and detail,
  `selected` strengthens the fill (active tab, transport buttons), `size`
  takes a number or `inherit`, and `title` names the icon for assistive
  technology (untitled icons are hidden from it). A missing glyph is added to
  `glyphs/*.ts` in the same style, never drawn inside a component. Icons do
  not mirror in RTL: pick `arrow-right` or `chevron-left` by where it points.
  `NoticeBanner` accepts a leading `icon`, as does `StatusChip`.
- The `dua-hands` glyph keeps the hand-drawn path the user chose for the
  reader's du'a button (two cupped hands under a spark). Do not redraw it
  unasked.
- The file-based icon overrides (`public/icons/*.svg`, `useIconUrl`) are
  retired: the navigation tabs take an `iconName` from the glyph table.
- Signature details of the refresh: the hero's illuminated corner (a fine
  medallion from `src/theme/ornaments/rosette.svg`, masked into the corner
  away from the title, with the glow behind it), the floating navigation dock
  with a pill that glides to the active tab, and `BookmarkRibbon`
  (`SurfaceCard ribbon="emerald|wird|gold"`), the silk ribbon that marks the
  card holding the member's reading.
- `HeroHeader` (navigation): emerald gradient hero, pure props
  (eyebrow/title/avatar/action/children). Optional `leading` comes before
  the avatar and `titleSx` styles only the heading. `heroBleedSx` cancels the shell
  padding. `tone="wird"` swaps in the blue `wirdHeroGrad` and blue glow/shimmer
  for daily Wird; contrast tests cover the gradient and overlapping decoration,
  including the translucent eyebrow text, above 4.5:1 in both modes.
  Wird hero controls use the light hero ink for visible keyboard focus.
  `CollapsibleCard`: native details/summary card with rotating chevron, lifted
  open state, optional `summaryEnd` and heading level.
- `SurfaceCard` and `CollapsibleCard` take `icon` (an `AppIcon` name) and optional
  `iconTone` (`primary | gold | wird`): a tinted tile (`CardIcon`) before the title. Every
  card on both settings pages has one; a new settings card should too. `CardIcon` can also
  stand alone at the start of a settings row.
- `SurfaceCard` takes `appear` for the staggered fadeUp entry and an optional
  `titleEnd` for the far end of the title row (outside the heading, so the
  card's accessible name stays the title); a link card
  (`href`) renders its `actions` row below the link area, never inside it, so
  the actions can be links of their own; `tone="gold"` gives a gold border
  over `goldCardBg` (surface → goldSoft, text-contrast guarded); `StatusChip`
  adds the gold `accent` tone. `SurfaceCard` and `StatusChip` also accept
  `tone="wird"` for dedicated blue surfaces; card text, badges, and focus rings
  are contrast guarded in both modes. `DonutChart` = the progress ring with
  a `cellRem` track and accepts an optional short center caption. The ring is a
  box of exactly its own size (never an inline SVG on the text baseline), the
  digits are centred on the ring and the percent sign hangs beside them outside
  the centred box, so the number stays in the middle whatever its length;
  `SegmentBar`
  neutral tone = cellRem; `AppNav` renders the 56×32 active pill on the bottom
  bar and the desktop rail. A `ShellTab` with `tone: 'gold'` keeps `goldInk`
  text and a `goldSoft` pill in both states and marks its active state with a
  2px `gold` ring around the pill. On mobile, the bar is fixed to the dynamic
  viewport's lower edge using `top: 100dvh` plus a self-height translation; do
  not replace that with `bottom: 0`, which can drift after toolbar or keyboard
  viewport changes in iOS 26 WebKit. The bar's list height is pinned to
  `appNavLayout.mobile.barBlockSize` (its natural 4.5rem) so other fixed layers
  can stack above it.
  `RecitationDock` (`src/components/recitation/`) is the reader's floating
  player: a 48px round gradient play button that becomes a card bar, both at
  the inline end (top-left in RTL). It is a zero-height sticky layer
  (`recitationDockLayout.top`: 8px below the safe area), so it floats over the
  page instead of pushing it down and never sits near the page nav or the tab
  bar; the reader decides where it rests (every reader hangs it under its
  sticky top bar). The visible control
  carries `data-recitation-dock` so scrolling code can measure what it covers.
  Verse buttons follow the page nav's book order
  (previous on the right) with mirrored skip icons. `QariPicker`,
  `VerseOverlapControl` (the advanced per-voice overlap slider with its test and
  reset), and `RecitationUnavailableDialog` are its Settings and failure
  companions.

Hard rules:

- Shared UI imports no `app` and no `data`.
- User-facing Arabic text comes from the strings module.
- All generated and fixed numeric UI copy uses Western digits (`0–9`), including
  Quran reader page and ayah numbers.
- A feature wording change updates that feature doc, not this doc.
- Public asset URLs use `import.meta.env.BASE_URL`.
- RTL theme and Emotion cache cover portals.
- Keep visible focus, semantic status contrast, mobile nav clearance, desktop RTL rail.
- Reading scale is shared and persisted. `ReadingScaleControl` uses a
  text-size tile on its disclosure and an adjust tile beside the slider.
- `.ayah.is-reciting` glows with a vertical gradient of two registered
  `@property` colors (`--ayah-glow-top/-bottom`), so the outgoing and incoming
  ayah crossfade at `MOTION.base`; without `@property`, or under reduced
  motion, it snaps. `box-decoration-break: clone` rounds each wrapped line
  separately; only block padding is used so justified lines never reflow. The
  active medallion turns `goldInk` and an active bismillah turns ink (gold on
  the glow is too faint); theme tests guard ink ≥ 4.5:1 and the medallion
  ≥ 3:1 on both glow stops in both modes.
- `.ayah.is-selected` adds a translucent emerald wash and inset line without
  reflow. On
  coarse pointers, mushaf runs disable text selection and the native callout.
- `.sajda-overline` decorates exact Quran phrases with a thin, text-colored upper
  line that scales with the reading font and follows natural line wrapping.

Update this doc when shared component API, theme contract, global copy ownership,
icon rule, or accessibility changes.
