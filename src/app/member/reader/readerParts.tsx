import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { AppIcon } from '@/components/icons';
import { Box, GlobalStyles, Stack, Typography, type Theme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { MushafPageSkeleton } from '@/components/feedback';
import { recitationDockLayout } from '@/components/navigation/layoutContracts';
import { AppButton } from '@/components/primitives';
import type { QuranPage, Surah } from '@/content/quran/types';
import { ayahEndMarker, toWesternDigits } from '@/content/quran/symbols';
import { splitSajdaPhrase } from '@/content/quran/sajda';
import { strings } from '@/content/strings.ar';
import { useAyahLongPress } from './insight/useAyahLongPress';
import { mushafSide, pageEdgeLines } from './readerPaging';
import { PAGE_GAP_PX, usePageSwipe, type PageTurn } from './usePageSwipe';
import { useQuranPage, type LoadedQuranPage } from './useQuranPage';

/**
 * Shared building blocks for the mushaf readers. Each reader owns its current
 * page (browse from the URL, assigned from keyed component state) and loads it
 * with `useQuranPage`; these parts render the sticky chrome, the prev/next nav
 * row, and the page body. Pure paging helpers live in `readerPaging.ts`.
 */

/**
 * While a reader is mounted, the page behind the mushaf takes the warm
 * `readerBg` tone (frameless reading surface, mock 3a); unmount restores the
 * app background automatically.
 */
export function ReaderBackground() {
  return (
    <GlobalStyles
      styles={(theme) => ({ body: { backgroundColor: theme.custom.readerBg } })}
    />
  );
}

/**
 * Sticky top chrome, redesigned as the slim emerald hero band (mock 3a/4c):
 * still bleeds to the content-column edges and stays sticky; the solid
 * gradient replaces the old translucent blur. `below` hangs just under the
 * band and travels with it without taking room in the flow — the free-browse
 * reader floats its recitation dock there.
 */
export function StickyChrome({
  children,
  below,
}: {
  children: ReactNode;
  below?: ReactNode;
}) {
  return (
    // Under a reader header that stays in view, the band rests below it.
    <Box sx={{ position: 'sticky', top: READER_HEAD_HEIGHT, zIndex: 10, mx: -4 }}>
      <ChromeBand>{children}</ChromeBand>
      {below ? (
        <Box sx={{ position: 'absolute', top: '100%', insetInline: 0, px: 4 }}>
          {below}
        </Box>
      ) : null}
    </Box>
  );
}

/** The height of the reader header that stays in view; 0 where none does. */
const READER_HEAD_VARIABLE = '--reader-head';
const READER_HEAD_HEIGHT = `var(${READER_HEAD_VARIABLE}, 0px)`;

/**
 * Keeps a reader's own header at the top of the screen while the page scrolls
 * under it, as the free-browse chrome does. It cancels the shell's padding so
 * the header bleeds to the edges, and publishes its height on the document
 * (`--reader-head`) so the page's running head can rest just below it.
 * `below` hangs under the header without taking room in the flow: the readers
 * float their recitation dock there.
 */
export function StickyReaderHeader({
  children,
  below,
}: {
  children: ReactNode;
  below?: ReactNode;
}) {
  const header = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = header.current;
    if (!element) return;
    const root = document.documentElement;
    const publish = () =>
      root.style.setProperty(
        READER_HEAD_VARIABLE,
        // Rounded down: the running head tucks under the header, never
        // leaving a sliver of the scrolling page between the two.
        `${Math.floor(element.getBoundingClientRect().height)}px`,
      );
    publish();
    // The header grows with the system font size and wraps on narrow screens.
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(publish) : undefined;
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      root.style.removeProperty(READER_HEAD_VARIABLE);
    };
  }, []);

  return (
    <Box
      ref={header}
      data-reader-header=""
      sx={{ position: 'sticky', top: 0, zIndex: 10, mx: -4, mt: -4 }}
    >
      {children}
      {below ? (
        <Box sx={{ position: 'absolute', top: '100%', insetInline: 0, px: 4 }}>
          {below}
        </Box>
      ) : null}
    </Box>
  );
}

function ChromeBand({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={(theme) => ({
        position: 'relative',
        px: 4,
        pt: 2.5,
        pb: 3.5,
        overflow: 'hidden',
        background: theme.custom.heroGrad,
        color: theme.custom.heroInk,
        borderRadius: `0 0 ${theme.custom.radii.hero}px ${theme.custom.radii.hero}px`,
        boxShadow: theme.custom.cardShadow,
      })}
    >
      <Box
        aria-hidden="true"
        sx={(theme) => ({
          position: 'absolute',
          inset: 0,
          background: theme.custom.heroGlow,
          pointerEvents: 'none',
        })}
      />
      <Box
        sx={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        {children}
      </Box>
    </Box>
  );
}

interface ReaderNavProps {
  onPrev: () => void;
  onNext: () => void;
  atStart: boolean;
  atEnd: boolean;
  indicator: string;
  progressIndicator?: string;
  /**
   * One compact action shown beside the page indicator, between the two
   * buttons: the assigned readers put the du'a button here.
   */
  extra?: ReactNode;
}

/**
 * RTL book navigation: السابقة sits on the right and التالية on the left,
 * each with a chevron pointing its own way (MUI icons do not mirror), and
 * with matching primary treatments whenever each action is enabled. Assigned
 * reading adds its chunk progress above the mushaf page label. The centre
 * holds the indicator and, at most, one icon action, so the row keeps three
 * visual groups however much it carries.
 */
export function ReaderNav({
  onPrev,
  onNext,
  atStart,
  atEnd,
  indicator,
  progressIndicator,
  extra,
}: ReaderNavProps) {
  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{ alignItems: 'center', justifyContent: 'space-between' }}
    >
      <AppButton
        onClick={onPrev}
        disabled={atStart}
        startIcon={<AppIcon name="chevron-right" />}
        sx={{ flex: 'none', opacity: atStart ? 0.4 : 1 }}
      >
        {strings.reader.prev}
      </AppButton>
      <Stack
        direction="row"
        spacing={2}
        sx={{ minWidth: 0, alignItems: 'center', justifyContent: 'center' }}
      >
        {extra}
        <Box
          component="span"
          sx={{
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 0.25,
            fontVariantNumeric: 'tabular-nums',
            textAlign: 'center',
            whiteSpace: 'nowrap',
          }}
        >
          {progressIndicator ? (
            <Typography
              component="span"
              color="inherit"
              sx={{ fontSize: '0.875rem', fontWeight: 700, lineHeight: 1.3 }}
            >
              {progressIndicator}
            </Typography>
          ) : null}
          <Typography
            component="span"
            color={progressIndicator ? 'inherit' : 'text.secondary'}
            sx={{
              fontSize: '0.875rem',
              fontWeight: progressIndicator ? 600 : 400,
              lineHeight: 1.3,
            }}
          >
            {indicator}
          </Typography>
        </Box>
      </Stack>
      <AppButton
        onClick={onNext}
        disabled={atEnd}
        endIcon={<AppIcon name="chevron-left" />}
        sx={{ flex: 'none', opacity: atEnd ? 0.4 : 1 }}
      >
        {strings.reader.next}
      </AppButton>
    </Stack>
  );
}

/** Width of one leaf in the page-edge stack: a hairline plus its paper. */
const PAGE_EDGE_LEAF_PX = 3;
/** How far the spine shade reaches into the page. */
const PAGE_SPINE_SHADE_PX = 44;
/** How dark the fold's shadows get, and how bright the bend of the sheet. */
const FOLD_SHADOW = 0.34;
const FOLD_HIGHLIGHT = 0.5;

/**
 * Makes the page read as one side of an open mushaf, so a member following
 * along in the printed book knows which side they are on. The outer side shows
 * the edges of the leaves stacked under the page (right for odd pages, left for
 * even ones) and the inner side darkens toward the spine. The stack's thickness
 * follows the position in the mushaf (`pageEdgeLines`).
 *
 * The app is RTL only, so inline-start is the physical right. Sides are set
 * with logical properties and gradients with angles: the RTL stylis pass flips
 * neither, which keeps a right-hand page on the right.
 *
 * With `onTurn`, a sideways swipe slides across the spine or folds the outer
 * edge over a stationary neighbour. Both use one strip, the next page waiting
 * off the left side and the previous one off the right (`nextPage`,
 * `prevPage`), so the neighbour is in view while the finger is still down and
 * the turn lands without a jump. The neighbours are drawn only once a touch
 * has landed on the page. A page turned any other way (the buttons, the
 * recitation) slides in from the side it lies on; the first page shown does
 * not animate.
 *
 * A fold never redraws a page. The open page stays as it is; the neighbour's
 * `FoldWindow` is laid along the crease over the uncovered side, and
 * `PageFold` lays the back of the sheet over the other. usePageSwipe moves
 * those layers with transforms it sets on them directly, so each one is
 * painted once, when the fold begins.
 */
export function MushafPageFrame({
  page,
  children,
  onTurn,
  canNext = false,
  canPrev = false,
  nextPage,
  prevPage,
  position = page,
}: {
  page: number;
  children: ReactNode;
  /**
   * Where the page stands in the reader's own sequence, when that is not the
   * mushaf order (an assigned chunk can wrap from 604 to 1). Decides which
   * side a new page slides in from.
   */
  position?: number;
  /** Sideways swipes turn the page through this; omit for no gesture. */
  onTurn?: (turn: PageTurn) => void;
  canNext?: boolean;
  canPrev?: boolean;
  /** The mushaf pages a swipe would bring in, shown while the finger drags. */
  nextPage?: number;
  prevPage?: number;
}) {
  // Neighbours cost two more pages of layout, so they wait for a first touch.
  const [armed, setArmed] = useState(false);
  // A swipe has already slid the new page into place: it must not slide again.
  const [swiped, setSwiped] = useState(false);
  const side = mushafSide(page);
  const swipe = usePageSwipe({
    side,
    onTurn: onTurn
      ? (turn) => {
          setSwiped(true);
          onTurn(turn);
        }
      : undefined,
    canNext,
    canPrev,
    onArm: () => setArmed(true),
  });
  const [shown, setShown] = useState<{ at: number; turn?: PageTurn }>({
    at: position,
  });
  const turn: PageTurn | undefined =
    shown.at === position
      ? shown.turn
      : swiped
        ? undefined
        : position > shown.at
          ? 'next'
          : 'prev';
  if (shown.at !== position) {
    setShown({ at: position, turn });
    if (swiped) setSwiped(false);
  }
  // The strip snaps back to rest in the commit that shows the new page; after
  // a swipe the page opens at its top in that same commit, so the neighbour
  // that slid in and the page that replaces it are in the same place.
  const resetSwipe = swipe.reset;
  useLayoutEffect(() => {
    if (resetSwipe()) window.scrollTo({ top: 0 });
  }, [resetSwipe, page, position]);
  const lines = pageEdgeLines(page);

  return (
    <Box
      data-mushaf-side={side}
      data-page-edge-lines={lines}
      {...swipe.handlers}
      sx={(theme) => ({
        position: 'relative',
        mx: -4,
        // Vertical scrolling and pinch stay the browser's; sideways is ours.
        touchAction: onTurn ? 'pan-y pinch-zoom' : undefined,
        // The neighbours wait just outside this box, and a fold stays in it.
        overflow: 'clip',
        // The fold's layers take no part in the page until a fold begins.
        '&:not([data-fold]) [data-page-fold], & [data-fold-shade]': { display: 'none' },
        '&[data-fold] [data-page-fold] [data-fold-shade]': { display: 'block' },
        // The neighbour a fold uncovers moves into its window, which sits over
        // the open page. The window is the paper's own colour, so above a
        // scrolled neighbour and below a short one it shows blank paper,
        // never the old text.
        '&[data-fold="next"] [data-fold-window="next"], &[data-fold="prev"] [data-fold-window="prev"]':
          {
            position: 'absolute',
            top: 0,
            insetInlineStart: 0,
            zIndex: 2,
            overflow: 'hidden',
            willChange: 'transform',
            backgroundColor: theme.custom.readerBg,
            '& > [data-fold-stage]': {
              position: 'absolute',
              top: 0,
              insetInlineStart: 0,
              willChange: 'transform',
            },
            '& > [data-fold-shade]': { display: 'block' },
            '& [data-page-leaf]': {
              insetInline: 0,
              maxHeight: '100lvh',
              overflow: 'clip',
            },
          },
      })}
    >
      <Box data-page-track="" sx={{ position: 'relative', willChange: 'transform' }}>
        {onTurn ? <PageGutter side={side} /> : null}
        <PageLeaf page={page} turn={turn}>
          {children}
        </PageLeaf>
        {onTurn && canNext && nextPage !== undefined ? (
          <FoldWindow from="next">
            {armed ? <PeekLeaf key={nextPage} page={nextPage} from="next" /> : null}
          </FoldWindow>
        ) : null}
        {onTurn && canPrev && prevPage !== undefined ? (
          <FoldWindow from="prev">
            {armed ? <PeekLeaf key={prevPage} page={prevPage} from="prev" /> : null}
          </FoldWindow>
        ) : null}
        {onTurn ? <PageFold /> : null}
      </Box>
    </Box>
  );
}

/**
 * One side of the open book: the page's content between its stack of leaf
 * edges (outer side) and the shade of the spine (inner side). As `peek` it is
 * a neighbour parked off one side of the strip, for the eyes only.
 */
function PageLeaf({
  page,
  children,
  turn,
  peek,
}: {
  page: number;
  children: ReactNode;
  /** How this page arrived, for the slide-in when a button turned it. */
  turn?: PageTurn | undefined;
  peek?: PageTurn;
}) {
  const side = mushafSide(page);
  const lines = pageEdgeLines(page);
  const edgeWidth = lines * PAGE_EDGE_LEAF_PX;
  const outer = side === 'right' ? 'Start' : 'End';
  const inner = side === 'right' ? 'End' : 'Start';
  // Both gradients run from the page outward: toward the stack's last leaf,
  // and toward the spine.
  const towardOuter = side === 'right' ? 90 : 270;
  const towardInner = side === 'right' ? 270 : 90;
  // Soften both ends so the edge never meets the header's rounded corners or
  // the navigation band as a hard stub.
  const fadeEnds =
    'linear-gradient(180deg, transparent 0, #000 44px, #000 calc(100% - 44px), transparent 100%)';

  return (
    <Box
      data-page-leaf={peek ?? 'current'}
      aria-hidden={peek ? true : undefined}
      inert={peek ? true : undefined}
      // A neighbour sits inside a fold window, which is laid out left to right.
      dir={peek ? 'rtl' : undefined}
      sx={(theme) => ({
        position: 'relative',
        minHeight: '70svh',
        [`paddingInline${inner}`]: theme.spacing(4),
        [`paddingInline${outer}`]: `calc(${theme.spacing(3)} + ${edgeWidth}px)`,
        ...(peek
          ? {
              position: 'absolute',
              top: 'var(--peek-top, 0px)',
              width: '100%',
              // The next page lies to the left of this one: in RTL that is
              // past the inline end, so its inline-start side meets our edge.
              [peek === 'next' ? 'insetInlineStart' : 'insetInlineEnd']:
                `calc(100% + ${PAGE_GAP_PX}px)`,
              pointerEvents: 'none',
              userSelect: 'none',
            }
          : null),
      })}
    >
      <Box
        aria-hidden="true"
        data-page-edge=""
        sx={(theme) => ({
          position: 'absolute',
          insetBlock: 0,
          [`insetInline${outer}`]: 0,
          width: edgeWidth,
          pointerEvents: 'none',
          backgroundColor: theme.custom.pageEdgePaper,
          backgroundImage: [
            // Leaves further down sit in the shade of the ones above them.
            `linear-gradient(${towardOuter}deg, transparent, ${theme.custom.pageSpineShade})`,
            `repeating-linear-gradient(${towardOuter}deg, ${theme.custom.pageEdgeLine} 0 1px, transparent 1px ${PAGE_EDGE_LEAF_PX}px)`,
          ].join(', '),
          maskImage: fadeEnds,
          WebkitMaskImage: fadeEnds,
        })}
      />
      <Box
        aria-hidden="true"
        data-page-spine=""
        sx={(theme) => ({
          position: 'absolute',
          insetBlock: 0,
          [`insetInline${inner}`]: 0,
          width: PAGE_SPINE_SHADE_PX,
          pointerEvents: 'none',
          backgroundImage: `linear-gradient(${towardInner}deg, transparent, ${theme.custom.pageSpineShade})`,
          maskImage: fadeEnds,
          WebkitMaskImage: fadeEnds,
        })}
      />
      {peek ? (
        children
      ) : (
        <Box
          key={page}
          data-page-content=""
          data-page-turn={turn}
          sx={(theme) => {
            const { fast, easing } = theme.custom.motion;
            return {
              '&[data-page-turn="next"]': {
                animation: `pageFromNext ${fast} ${easing}`,
              },
              '&[data-page-turn="prev"]': {
                animation: `pageFromPrev ${fast} ${easing}`,
              },
            };
          }}
        >
          {children}
        </Box>
      )}
    </Box>
  );
}

/**
 * The fold of the book, drawn in the gap beside the open page's spine side: a
 * valley of shade with a dark crease down the middle. It waits just outside
 * the frame and comes into view with the page across the fold, so the two
 * pages of a spread read as one open book. The outer side gets no fold: past
 * it lies the next leaf, not the other half of this spread.
 */
function PageGutter({ side }: { side: 'right' | 'left' }) {
  const inner = side === 'right' ? 'End' : 'Start';
  return (
    <Box
      aria-hidden="true"
      data-page-gutter=""
      sx={(theme) => {
        const shade = theme.custom.pageSpineShade;
        const crease = alpha(theme.palette.common.black, 0.3);
        return {
          position: 'absolute',
          insetBlock: 0,
          [`insetInline${inner}`]: -PAGE_GAP_PX,
          width: PAGE_GAP_PX,
          pointerEvents: 'none',
          backgroundColor: theme.custom.pageEdgePaper,
          backgroundImage: [
            `linear-gradient(90deg, transparent calc(50% - 1px), ${crease} 50%, transparent calc(50% + 1px))`,
            `linear-gradient(90deg, ${shade}, ${crease} 50%, ${shade})`,
          ].join(', '),
        };
      }}
    />
  );
}

/** How far the fold's shading reaches from the crease and from the free edge. */
const FOLD_SHADE_PX = 40;

/** Shading that usePageSwipe fades in as the sheet lifts. */
const foldShade = (gradient: string) =>
  ({
    position: 'absolute',
    insetBlock: 0,
    width: FOLD_SHADE_PX,
    opacity: 0,
    pointerEvents: 'none',
    backgroundImage: gradient,
  }) as const;

/**
 * The home of a neighbouring page. At rest it is nothing: two plain boxes
 * around a page that is parked off one side of the strip. When that page is
 * being uncovered by a fold, the frame turns the outer box into a window laid
 * along the crease on the uncovered side, and the inner one into a stage that
 * undoes the window's turn, so the page inside lies square under the open one
 * and shows only where the sheet has lifted. Both are laid out left to right:
 * usePageSwipe places them in physical pixels.
 */
function FoldWindow({ from, children }: { from: PageTurn; children: ReactNode }) {
  return (
    <Box data-fold-window={from} data-fold-part="" dir="ltr">
      <Box data-fold-stage="" data-fold-part="" dir="ltr">
        {children}
      </Box>
      {/* The uncovered page lies in shade right beside the crease. */}
      <Box
        aria-hidden="true"
        data-fold-shade=""
        data-fold-part=""
        sx={(theme) => {
          const dark = theme.palette.mode === 'dark';
          const cast = dark ? FOLD_SHADOW * 1.6 : FOLD_SHADOW;
          const shade = (strength: number) => alpha(theme.palette.common.black, strength);
          return {
            ...foldShade(
              `linear-gradient(90deg, transparent, ${shade(cast * 0.4)} 70%, ${shade(cast)})`,
            ),
            // The window's edge on the crease.
            insetInlineEnd: 0,
          };
        }}
      />
    </Box>
  );
}

/**
 * The sheet being turned from the outer edge: a window laid along the crease
 * over the side the sheet still covers, holding the paper back of the sheet,
 * mirrored across the crease. The back carries the thin line of its free edge
 * and the shadow it throws on the page; a strip along the crease gives the
 * bend its dark root and the light it catches. Nothing in here is redrawn
 * while the finger moves: usePageSwipe only moves the window and the sheet.
 */
function PageFold() {
  return (
    <Box
      aria-hidden="true"
      data-page-fold=""
      data-fold-part=""
      dir="ltr"
      sx={(theme) => {
        const { pageEdgePaper, pageEdgeLine } = theme.custom;
        const dark = theme.palette.mode === 'dark';
        const shade = (strength: number) => alpha(theme.palette.common.black, strength);
        const light = alpha(theme.palette.common.white, dark ? 0.1 : FOLD_HIGHLIGHT);
        const cast = dark ? FOLD_SHADOW * 1.6 : FOLD_SHADOW;
        return {
          position: 'absolute',
          top: 0,
          insetInlineStart: 0,
          zIndex: 3,
          overflow: 'hidden',
          pointerEvents: 'none',
          willChange: 'transform',
          '& [data-fold-flap]': {
            position: 'absolute',
            top: 0,
            insetInlineStart: 0,
            willChange: 'transform',
            backgroundColor: pageEdgePaper,
            // The free edge: a thin line, and paper that dims toward it.
            backgroundImage: `linear-gradient(90deg, ${pageEdgeLine} 0, ${pageEdgeLine} 1px, ${shade(dark ? 0.26 : 0.1)} 1px, transparent ${FOLD_SHADE_PX}px)`,
            boxShadow: `0 0 20px ${shade(Math.min(0.9, cast * 1.3))}`,
          },
          // From the crease into the flap: the dark root of the bend, then
          // the light it catches.
          '& [data-fold-shade]': {
            ...foldShade(
              `linear-gradient(90deg, ${shade(0.22)} 0, ${light} 7px, transparent)`,
            ),
            insetInlineStart: 0,
          },
        };
      }}
    >
      <Box data-fold-flap="" data-fold-part="" />
      <Box data-fold-shade="" data-fold-part="" />
    </Box>
  );
}

/** A neighbouring page, loaded and drawn beside the open one for the swipe. */
function PeekLeaf({ page, from }: { page: number; from: PageTurn }) {
  const loaded = useQuranPage(page);
  return (
    <PageLeaf page={page} peek={from}>
      <QuranPageContent loaded={loaded} showSurahName />
    </PageLeaf>
  );
}

/** Reader status line for the per-page load-error message. */
function ReaderMessage({ text, danger = false }: { text: string; danger?: boolean }) {
  return (
    <Typography
      sx={{ py: 10, textAlign: 'center' }}
      color={danger ? 'error.main' : 'text.secondary'}
    >
      {text}
    </Typography>
  );
}

/**
 * A page of placeholder lines while the page body loads. A page the service
 * worker already holds arrives within a frame or two, so the lines stay
 * invisible for a moment first: only a real wait shows them.
 */
function PageLoading() {
  return (
    <Box
      sx={(theme) => ({
        animation: `fadeUp ${theme.custom.motion.fast} ${theme.custom.motion.easingSoft} 0.2s both`,
      })}
    >
      <MushafPageSkeleton />
    </Box>
  );
}

/**
 * Render one loaded mushaf page: its running head (surah and juz), its
 * blocks, then its folio. Composition
 * happens in render (memoised on the loaded page), so later props such as the
 * recitation highlight re-render it without reloading anything.
 */
export function QuranPageContent({
  loaded,
  showSurahName = false,
  stickyHead = false,
  activeKey,
  onAyahTap,
  onAyahLongPress,
  selectedKey,
}: {
  loaded: LoadedQuranPage;
  showSurahName?: boolean;
  /** Keep the running head in view, below the reader's header, on scroll. */
  stickyHead?: boolean;
  /** The recited item (`S:A`, or `b:S` for a basmala) to highlight. */
  activeKey?: string;
  /** While set, tapping an ayah or bismillah reports its key. */
  onAyahTap?: (key: string) => void;
  selectedKey?: string;
  onAyahLongPress?: (key: string) => void;
}) {
  const gestures = useAyahLongPress(loaded.page, onAyahLongPress);
  const blocks = useMemo(
    () =>
      loaded.status === 'ready'
        ? composePageBlocks(loaded.data, loaded.surahsById, activeKey, selectedKey)
        : null,
    [loaded, activeKey, selectedKey],
  );

  const onClick = (event: MouseEvent<HTMLElement>): void => {
    if (!onAyahTap) return;
    // Selecting text to copy is not a request to recite.
    const selection = window.getSelection();
    if (selection && !selection.isCollapsed) return;
    const target = (event.target as Element | null)?.closest<HTMLElement>(
      '[data-ayah], [data-basmala]',
    );
    if (!target) return;
    const { ayah, basmala } = target.dataset;
    onAyahTap(ayah ?? `b:${basmala}`);
  };

  if (loaded.status === 'loading') return <PageLoading />;
  if (loaded.status === 'error')
    return <ReaderMessage text={strings.quran.loadError} danger />;
  return (
    <Stack
      spacing={2}
      {...gestures}
      onClick={onAyahTap ? onClick : undefined}
      data-recitation-tappable={onAyahTap ? '' : undefined}
    >
      {showSurahName && loaded.firstSurah ? (
        <PageRunningHead
          surah={loaded.firstSurah}
          juz={loaded.data.juz}
          sticky={stickyHead}
        />
      ) : null}
      {blocks}
      <PageFolio page={loaded.page} />
    </Stack>
  );
}

/** The gold cartouche shared by the page's running head and its folio. */
function cartoucheSx(theme: Theme) {
  return {
    minHeight: 32,
    boxSizing: 'border-box',
    display: 'inline-flex',
    alignItems: 'center',
    px: 3,
    border: `1px solid ${theme.custom.gold}`,
    borderRadius: `${theme.custom.radii.pill}px`,
    bgcolor: theme.custom.goldSoft,
    color: theme.custom.goldInk,
    fontFamily: 'var(--font-quran)',
    fontWeight: 600,
    lineHeight: 1.4,
    whiteSpace: 'nowrap',
  } as const;
}

/**
 * The line a printed mushaf runs along the top of every page: the surah the
 * page opens in on the right, its juz on the left. The row is as tall as the
 * floating play button, which rests over its left end, so the juz label keeps
 * clear of it.
 *
 * `sticky` keeps the line in view while the page scrolls: it rests just below
 * the reader's header (`--reader-head`), on a band of the paper's own colour
 * that the text passes under.
 */
function PageRunningHead({
  surah,
  juz,
  sticky = false,
}: {
  surah: Surah;
  juz: number;
  sticky?: boolean;
}) {
  return (
    <Box
      data-page-head=""
      data-sticky={sticky ? '' : undefined}
      sx={(theme) => ({
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 2,
        minHeight: recitationDockLayout.buttonSize,
        paddingInlineEnd: `${recitationDockLayout.buttonSize + 8}px`,
        ...(sticky && {
          position: 'sticky',
          top: READER_HEAD_HEIGHT,
          // Over the page's text and surah bands, under a fold.
          zIndex: 1,
          backgroundColor: theme.custom.readerBg,
          // The text fades into the band instead of being cut by its edge.
          '&::after': {
            content: '""',
            position: 'absolute',
            insetInline: 0,
            top: '100%',
            height: 10,
            pointerEvents: 'none',
            backgroundImage: `linear-gradient(180deg, ${theme.custom.readerBg}, ${alpha(theme.custom.readerBg, 0)})`,
          },
        }),
      })}
    >
      <Typography
        component="h2"
        aria-label={`${strings.reader.surahHeading} ${surah.name} ${toWesternDigits(surah.id)}`}
        sx={(theme) => ({
          ...cartoucheSx(theme),
          minWidth: 0,
          fontSize: '1.0625rem',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        })}
      >
        {strings.reader.surahHeading} {surah.name}
      </Typography>
      <Typography
        component="span"
        sx={(theme) => ({
          ...cartoucheSx(theme),
          flex: 'none',
          fontSize: '0.9375rem',
        })}
      >
        {strings.reader.juz} {toWesternDigits(juz)}
      </Typography>
    </Box>
  );
}

/** The page number at the foot of the page, between two hairlines. */
function PageFolio({ page }: { page: number }) {
  const rule = (
    <Box
      aria-hidden="true"
      sx={(theme) => ({ flex: 1, height: '1px', bgcolor: theme.custom.pageEdgeLine })}
    />
  );
  return (
    <Box
      data-page-folio=""
      aria-label={`${strings.reader.page} ${toWesternDigits(page)}`}
      role="img"
      sx={{ display: 'flex', alignItems: 'center', gap: 3, pt: 2 }}
    >
      {rule}
      <Box
        component="span"
        aria-hidden="true"
        dir="ltr"
        sx={(theme) => ({
          ...cartoucheSx(theme),
          minWidth: 44,
          justifyContent: 'center',
          fontFamily: 'inherit',
          fontSize: '0.875rem',
          fontVariantNumeric: 'tabular-nums',
        })}
      >
        {toWesternDigits(page)}
      </Box>
      {rule}
    </Box>
  );
}

// -----------------------------------------------------------------------------
// Page composition — turn a QuranPage into surah bands, Bismillah, and
// justified ayah runs with gold font-glyph ayah medallions. The mushaf text is
// frameless (edge-to-edge with the page padding) per the redesign.
// -----------------------------------------------------------------------------

function composePageBlocks(
  page: QuranPage,
  surahs: ReadonlyMap<number, Surah>,
  activeKey: string | undefined,
  selectedKey: string | undefined,
): ReactNode[] {
  const blocks: ReactNode[] = [];
  let run: ReactNode[] = [];
  let runSurah = -1;
  let key = 0;

  const flush = (): void => {
    if (run.length === 0) return;
    blocks.push(
      <Box key={`run-${key++}`} component="p" className="quran-text" sx={{ m: 0 }}>
        {run}
      </Box>,
    );
    run = [];
  };

  for (const ayah of page.ayat) {
    if (ayah.surah !== runSurah) {
      flush();
      runSurah = ayah.surah;
      // A new surah begins on this page when its first ayah appears here.
      if (ayah.ayah === 1)
        blocks.push(
          <SurahHeader
            key={`head-${key++}`}
            surah={surahs.get(ayah.surah)}
            reciting={activeKey === `b:${ayah.surah}`}
          />,
        );
    }
    // One span per ayah (text + medallion) so the recitation can highlight it;
    // the wrapper leaves the text content unchanged. The ayah-end medallion is
    // the font glyph `۝` + Western-digit number, colored gold via the retained
    // `.ayah-marker` rule — never an SVG (design decision).
    const ayahKey = `${ayah.surah}:${ayah.ayah}`;
    const sajda = splitSajdaPhrase(ayah);
    run.push(
      <span
        key={`ayah-${ayahKey}`}
        className={`ayah${activeKey === ayahKey ? ' is-reciting' : ''}${selectedKey === ayahKey ? ' is-selected' : ''}`}
        data-ayah={ayahKey}
      >
        {sajda ? (
          <>
            {sajda.before}
            <span className="sajda-overline">{sajda.phrase}</span>
            {sajda.after}
          </>
        ) : (
          ayah.text
        )}{' '}
        <span className="ayah-marker">{ayahEndMarker(ayah.ayah)}</span>
      </span>,
      ' ',
    );
  }
  flush();
  return blocks;
}

/**
 * The compact surah band (mock 3a): emerald cartouche with gold eight-point
 * stars and the surah name in the Quran font; the bismillah follows as its own
 * centered gold line, outside the band.
 */
function SurahHeader({
  surah,
  reciting,
}: {
  surah: Surah | undefined;
  /** The reciter's basmala for this surah is playing. */
  reciting: boolean;
}) {
  return (
    <Box sx={{ my: 2 }}>
      <Box
        sx={(theme) => ({
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 3,
          px: 4,
          pt: 2.5,
          pb: 3,
          borderRadius: `${theme.custom.radii.button}px`,
          background: theme.custom.primaryBtnGradient,
          boxShadow: theme.custom.btnShadow,
        })}
      >
        <Box
          aria-hidden="true"
          sx={(theme) => ({
            position: 'absolute',
            top: 0,
            insetInlineEnd: '-20%',
            width: 44,
            height: '200%',
            background: `linear-gradient(180deg, transparent, ${theme.custom.heroShimmer}, transparent)`,
            animation: `shimmer ${theme.custom.motion.floaty} ${theme.custom.motion.easingSoft} infinite`,
            pointerEvents: 'none',
          })}
        />
        <GoldStar />
        <Typography
          component="span"
          sx={(theme) => ({
            fontFamily: 'var(--font-quran)',
            fontSize: '1.375rem',
            // Vertical centering of the tall Quran face inside the compact
            // band (EXECUTION §6 gotcha).
            lineHeight: 1,
            transform: 'translateY(-3px)',
            position: 'relative',
            color: theme.custom.surahBandInk,
          })}
        >
          {surah ? `${strings.reader.surahHeading} ${surah.name}` : ''}
        </Typography>
        <GoldStar />
      </Box>
      {surah?.bismillahPre ? (
        <Box
          component="p"
          className="quran-text"
          sx={(theme) => ({
            mt: 3,
            mb: 0,
            textAlign: 'center',
            lineHeight: 'normal',
            fontSize: 'calc(1.2rem * var(--reading-scale))',
            color: theme.custom.goldInk,
          })}
        >
          <span
            className={reciting ? 'ayah is-reciting' : 'ayah'}
            data-basmala={surah.id}
          >
            {strings.reader.bismillah}
          </span>
        </Box>
      ) : null}
    </Box>
  );
}

/** The band's eight-point star, from the shared icon set. */
function GoldStar() {
  return (
    <AppIcon
      name="rosette"
      size={20}
      tone="gold"
      sx={(theme) => ({ flex: 'none', position: 'relative', color: theme.custom.gold })}
    />
  );
}
