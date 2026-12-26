/**
 * خَتْمة design tokens — single source of truth for the "مِشكاة" refresh:
 * jewel tones on porcelain. The app chrome is cool and clean so emerald reads
 * fresh and gold stays rare; warm paper is kept for the mushaf page alone.
 *
 * Components read these through the MUI theme (`createKhatmaTheme` →
 * `palette` / `theme.custom`) only — no literal colors, radii, shadows, or
 * timings belong in component code. Change a token here → the whole app
 * updates in both modes.
 */

export type ThemeMode = 'light' | 'dark';
export type GradientStrength = 'none' | 'subtle' | 'bold';

export interface ColorTokens {
  bg: string;
  surface: string;
  /** A quieter surface for wells, tracks and nested rows on a card. */
  surfaceSunken: string;
  ink: string;
  muted: string;
  border: string;
  emerald: string;
  emerald2: string;
  /** Soft emerald wash for icon wells and selected rows. */
  emeraldSoft: string;
  gold: string;
  goldSoft: string;
  goldInk: string;
  wird: string;
  wirdSoft: string;
  wirdInk: string;
  coverage: string;
  coverageSoft: string;
  coverageInk: string;
  coverageOn: string;
  heroInk: string;
  onEmerald: string;
  cellRem: string;
  tabActiveBg: string;
  tabActiveInk: string;
  tabIdle: string;
  danger: string;
  success: string;
  successStrong: string;
  warn: string;
  warnStrong: string;
  readerBg: string;
  medalCenter: string;
  surahBandInk: string;
  heroGrad: string;
  /** Blue daily Wird surfaces, separate from achievement/status gold. */
  wirdHeroGrad: string;
  wirdCardBg: string;
  wirdHeroGlow: string;
  wirdHeroShimmer: string;
  /** Gold-tinted card variant: surface → goldSoft, so text keeps its AA floor. */
  goldCardBg: string;
  heroGlow: string;
  heroPill: string;
  heroPillBorder: string;
  heroShimmer: string;
  /** Line color of the rosette cropped into every hero's corner. */
  heroOrnament: string;
  /** The page-wide light behind the top of every screen. */
  canvasGlow: string;
  cardShadow: string;
  /** Lifted layers: the navigation dock, sheets, the floating player. */
  floatShadow: string;
  btnShadow: string;
  goldBtnShadow: string;
  /** The navigation dock's translucent paper (it floats over content). */
  dockBg: string;
  /** Silk bookmark ribbons: reading, daily Wird, finished. */
  ribbonGrad: string;
  ribbonWirdGrad: string;
  ribbonGoldGrad: string;
  /** Gold achievements and the cooler, gold-edged page completion action. */
  goldBtnGrad: string;
  roundFinishGrad: string;
  /**
   * The recited ayah's gold glow, top → bottom stop of a vertical gradient
   * over the reader background (ink and the active marker contrast-guarded).
   */
  ayahGlowTop: string;
  ayahGlowBottom: string;
  /**
   * The mushaf page's book edge in the readers: the paper of the leaves
   * stacked under the open page, the hairline between two leaves, and the
   * shade where the page curves into the spine. Decorative, no contrast floor.
   */
  pageEdgePaper: string;
  pageEdgeLine: string;
  pageSpineShade: string;
}

export const TOKENS: Record<ThemeMode, ColorTokens> = {
  light: {
    bg: '#f4f6f2',
    surface: '#fffffb',
    surfaceSunken: '#f1f4ef',
    ink: '#152d28',
    muted: '#50665f',
    border: '#dce5df',
    emerald: '#006f60',
    emerald2: '#004c43',
    emeraldSoft: '#e3f1ec',
    gold: '#d3a344',
    goldSoft: '#fff3d6',
    goldInk: '#7a5500',
    wird: '#225c96',
    wirdSoft: '#eaf3ff',
    wirdInk: '#1e5388',
    coverage: '#76418d',
    coverageSoft: '#f1e6f6',
    coverageInk: '#592b70',
    coverageOn: '#ffffff',
    heroInk: '#f1fbf7',
    onEmerald: '#ffffff',
    cellRem: '#e1e9e3',
    tabActiveBg: 'rgba(0,111,96,.12)',
    tabActiveInk: '#004c43',
    tabIdle: '#5f746d',
    danger: '#b13238',
    success: '#217044',
    successStrong: '#1a5a37',
    warn: '#994600',
    warnStrong: '#7d3900',
    readerBg: '#f7f1e1',
    medalCenter: '#fffaee',
    surahBandInk: '#fdf3d8',
    heroGrad: 'linear-gradient(145deg,#006a5b 0%,#00574c 52%,#003d36 100%)',
    wirdHeroGrad: 'linear-gradient(145deg,#1b4f82 0%,#143f69 52%,#0e3052 100%)',
    wirdCardBg: 'linear-gradient(160deg,#fffffb 0%,#eaf3ff 100%)',
    wirdHeroGlow:
      'radial-gradient(120% 90% at 10% -14%, rgba(145,197,255,.20), transparent 55%)',
    wirdHeroShimmer: 'rgba(145,197,255,.12)',
    goldCardBg: 'linear-gradient(160deg,#fffffb 0%,#fff3d6 100%)',
    heroGlow:
      'radial-gradient(110% 90% at 8% -18%, rgba(211,163,68,.30), transparent 58%)',
    heroPill: 'rgba(255,255,255,.14)',
    heroPillBorder: 'rgba(255,255,255,.22)',
    heroShimmer: 'rgba(255,255,255,.16)',
    heroOrnament: 'rgba(255,255,255,.13)',
    canvasGlow:
      'radial-gradient(90% 46% at 50% -8%, rgba(0,111,96,.10), rgba(0,111,96,0) 72%)',
    cardShadow: '0 1px 2px rgba(21,45,40,.05), 0 10px 26px rgba(21,45,40,.06)',
    floatShadow: '0 2px 6px rgba(21,45,40,.08), 0 18px 40px rgba(21,45,40,.16)',
    btnShadow: '0 8px 18px rgba(0,111,96,.26)',
    goldBtnShadow: '0 8px 18px rgba(176,128,24,.30)',
    dockBg: 'rgba(255,255,251,.84)',
    ribbonGrad: 'linear-gradient(180deg,#0a8a76 0%,#005a4e 100%)',
    ribbonWirdGrad: 'linear-gradient(180deg,#3477b9 0%,#1b4f82 100%)',
    ribbonGoldGrad: 'linear-gradient(180deg,#e9c269 0%,#c08f2b 100%)',
    goldBtnGrad: 'linear-gradient(135deg,#f3d589 0%,#deb352 100%)',
    roundFinishGrad: 'linear-gradient(135deg,#15568a 0%,#213e7a 100%)',
    ayahGlowTop: 'rgba(211,163,68,.14)',
    ayahGlowBottom: 'rgba(211,163,68,.36)',
    pageEdgePaper: '#fcf8ed',
    pageEdgeLine: 'rgba(110,84,30,.42)',
    pageSpineShade: 'rgba(84,62,20,.2)',
  },
  dark: {
    bg: '#0c1717',
    surface: '#152525',
    surfaceSunken: '#101e1e',
    ink: '#f2f6ef',
    muted: '#abc0ba',
    border: '#2b3f3b',
    emerald: '#66dfc0',
    emerald2: '#38bc9e',
    emeraldSoft: '#16332e',
    gold: '#f2cb73',
    goldSoft: '#342b18',
    goldInk: '#f2cb73',
    wird: '#91c5ff',
    wirdSoft: '#172d43',
    wirdInk: '#91c5ff',
    coverage: '#d4a4ed',
    coverageSoft: '#432f50',
    coverageInk: '#eed5fc',
    coverageOn: '#30173b',
    heroInk: '#f1fbf7',
    onEmerald: '#082520',
    cellRem: '#263b37',
    tabActiveBg: 'rgba(102,223,192,.16)',
    tabActiveInk: '#7ae8cb',
    tabIdle: '#8ea39c',
    danger: '#ff9999',
    success: '#82d9a1',
    successStrong: '#9be3b5',
    warn: '#ffb579',
    warnStrong: '#ffc797',
    readerBg: '#141e1c',
    medalCenter: '#102120',
    surahBandInk: '#fbeecb',
    heroGrad: 'linear-gradient(145deg,#0b5a4d 0%,#07403a 52%,#052b28 100%)',
    wirdHeroGrad: 'linear-gradient(145deg,#1a476f 0%,#133757 52%,#0d2840 100%)',
    wirdCardBg: 'linear-gradient(160deg,#152525 0%,#172d43 100%)',
    wirdHeroGlow:
      'radial-gradient(120% 90% at 10% -14%, rgba(145,197,255,.16), transparent 55%)',
    wirdHeroShimmer: 'rgba(145,197,255,.12)',
    goldCardBg: 'linear-gradient(160deg,#152525 0%,#342b18 100%)',
    heroGlow:
      'radial-gradient(110% 90% at 8% -18%, rgba(242,203,115,.22), transparent 58%)',
    heroPill: 'rgba(255,255,255,.11)',
    heroPillBorder: 'rgba(255,255,255,.18)',
    heroShimmer: 'rgba(255,255,255,.12)',
    heroOrnament: 'rgba(255,255,255,.10)',
    canvasGlow:
      'radial-gradient(90% 46% at 50% -8%, rgba(102,223,192,.10), rgba(102,223,192,0) 72%)',
    cardShadow: '0 1px 2px rgba(0,0,0,.30), 0 12px 28px rgba(0,0,0,.28)',
    floatShadow: '0 2px 6px rgba(0,0,0,.4), 0 20px 44px rgba(0,0,0,.5)',
    btnShadow: '0 8px 20px rgba(56,188,158,.24)',
    goldBtnShadow: '0 8px 20px rgba(242,203,115,.18)',
    dockBg: 'rgba(21,37,37,.82)',
    ribbonGrad: 'linear-gradient(180deg,#66dfc0 0%,#2a9c83 100%)',
    ribbonWirdGrad: 'linear-gradient(180deg,#91c5ff 0%,#4a86c6 100%)',
    ribbonGoldGrad: 'linear-gradient(180deg,#f7dc96 0%,#c79a3a 100%)',
    goldBtnGrad: 'linear-gradient(135deg,#f6d88a 0%,#dcae4b 100%)',
    roundFinishGrad: 'linear-gradient(135deg,#266ba6 0%,#35529a 100%)',
    ayahGlowTop: 'rgba(242,203,115,.10)',
    ayahGlowBottom: 'rgba(242,203,115,.24)',
    pageEdgePaper: '#1b2826',
    pageEdgeLine: 'rgba(242,203,115,.30)',
    pageSpineShade: 'rgba(0,0,0,.5)',
  },
};

export type MedalTier = 'bronze' | 'silver' | 'gold';

/** Highlight → body → shadow stops for one metallic achievement finish. */
export interface MedalStops {
  hi: string;
  mid: string;
  lo: string;
}

/**
 * Achievement-shield metals. Decorative fills only — text on or beside a
 * shield uses the regular ink tokens, so these carry no contrast floor.
 */
export const MEDALS: Record<ThemeMode, Record<MedalTier, MedalStops>> = {
  light: {
    bronze: { hi: '#f2c9a1', mid: '#b8733a', lo: '#7a4520' },
    silver: { hi: '#f7f9fb', mid: '#a7b1ba', lo: '#66717c' },
    gold: { hi: '#f7e4a8', mid: '#d3a344', lo: '#86651c' },
  },
  dark: {
    bronze: { hi: '#efc39a', mid: '#c4834a', lo: '#7d4a25' },
    silver: { hi: '#f2f5f7', mid: '#b4bec7', lo: '#6c7782' },
    gold: { hi: '#f6e0a0', mid: '#e2b95e', lo: '#8f6c26' },
  },
};

export const RADII = {
  phone: 38,
  hero: 30,
  card: 20,
  cardSm: 16,
  button: 14,
  pill: 10,
  tabPill: 16,
  ayah: 8,
  /** The floating navigation dock and bottom sheets. */
  dock: 26,
  /** Fully round ends: chips that should read as capsules. */
  round: 999,
} as const;

/**
 * Font stacks mirror the `--font-ui` / `--font-quran` CSS variables in
 * `globalStyles.ts` — the refresh keeps the existing fonts.
 */
export const FONTS = {
  ui: "'Tajawal', system-ui, -apple-system, 'Segoe UI', sans-serif",
  quran: "'Amiri Quran', 'Scheherazade New', 'serif'",
} as const;

/** Reading-scale multipliers driven by data-reading-scale on <html>. */
export const READING_SCALE = [0.9, 1, 1.15, 1.3, 1.5] as const;

export const MOTION = {
  /** Press feedback, hover, the gliding navigation pill. */
  quick: '0.18s',
  fast: '0.25s',
  base: '0.5s',
  slow: '0.8s',
  /** Ambient loops: hero shimmer sweep, idle avatar float, the rosette's drift. */
  shimmer: '5s',
  floaty: '6s',
  drift: '90s',
  easing: 'cubic-bezier(.2,.7,.3,1)',
  easingSoft: 'ease-in-out',
  /** Settles with a small overshoot: the bookmark, the finish check. */
  spring: 'cubic-bezier(.2,.9,.3,1.25)',
} as const;

/** Card gradient — derived from user params, never hardcoded per component. */
const CARD_STOPS: Record<GradientStrength, Record<ThemeMode, [string, string]>> = {
  none: { light: ['#fffffb', '#fffffb'], dark: ['#152525', '#152525'] },
  subtle: { light: ['#fffffb', '#f9fbf7'], dark: ['#172929', '#132222'] },
  bold: { light: ['#fffffb', '#eef4ef'], dark: ['#1b3030', '#0f1c1c'] },
};

export function cardGradient(
  mode: ThemeMode,
  strength: GradientStrength = 'subtle',
  angle = 160,
): string {
  const [a, b] = CARD_STOPS[strength][mode];
  return a === b ? a : `linear-gradient(${angle}deg, ${a} 0%, ${b} 100%)`;
}

export const primaryBtnGradient = (mode: ThemeMode): string =>
  `linear-gradient(135deg, ${TOKENS[mode].emerald}, ${TOKENS[mode].emerald2})`;
