import { alpha, createTheme, type Theme } from '@mui/material/styles';
import rosetteUrl from '@/theme/ornaments/rosette.svg';
import {
  MEDALS,
  MOTION,
  RADII,
  TOKENS,
  cardGradient,
  primaryBtnGradient,
  type GradientStrength,
  type MedalStops,
  type MedalTier,
  type ThemeMode,
} from '@/theme/tokens';

/**
 * Centralized MUI theme for the Arabic RTL member and admin apps.
 *
 * Built per mode by {@link createKhatmaTheme} from the redesign token maps in
 * `tokens.ts` (light values match the pre-redesign palette; WCAG-AA contrast
 * for both modes is guarded by the theme tests). Non-palette design tokens ride
 * along in `theme.custom` so shared components can style from the theme alone —
 * never from app state and never from literals.
 */

/** Non-palette redesign tokens exposed to components via `theme.custom`. */
export interface CustomThemeTokens {
  surfaceSunken: string;
  emeraldSoft: string;
  gold: string;
  goldSoft: string;
  goldInk: string;
  wird: string;
  wirdSoft: string;
  wirdInk: string;
  /** The personal coverage map: its own hue, apart from the collective grid. */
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
  readerBg: string;
  medalCenter: string;
  surahBandInk: string;
  heroGrad: string;
  wirdHeroGrad: string;
  wirdCardBg: string;
  wirdHeroGlow: string;
  wirdHeroShimmer: string;
  goldCardBg: string;
  heroGlow: string;
  heroPill: string;
  heroPillBorder: string;
  heroShimmer: string;
  heroOrnament: string;
  /** The rosette drawing, as a CSS `url()` for `mask-image`. */
  heroOrnamentMask: string;
  canvasGlow: string;
  cardShadow: string;
  floatShadow: string;
  btnShadow: string;
  goldBtnShadow: string;
  dockBg: string;
  ribbonGrad: string;
  ribbonWirdGrad: string;
  ribbonGoldGrad: string;
  goldBtnGrad: string;
  roundFinishGrad: string;
  ayahGlowTop: string;
  ayahGlowBottom: string;
  pageEdgePaper: string;
  pageEdgeLine: string;
  pageSpineShade: string;
  /** Resolved card background — a gradient string, or a solid color for strength "none". */
  cardBg: string;
  primaryBtnGradient: string;
  /** Achievement-shield metals for the current mode. */
  medals: Record<MedalTier, MedalStops>;
  radii: typeof RADII;
  motion: typeof MOTION;
}

declare module '@mui/material/styles' {
  interface Theme {
    custom: CustomThemeTokens;
  }
  interface ThemeOptions {
    custom?: CustomThemeTokens;
  }
}

export interface KhatmaThemeOptions {
  /** Card-gradient strength; a runtime parameter, defaults to the design's "subtle". */
  cardStrength?: GradientStrength;
  /** Card-gradient angle in degrees; defaults to the design's 160. */
  cardAngle?: number;
}

/**
 * Build the app theme for one mode. Exported as a factory so the provider can
 * rebuild on theme-mode changes and tests can construct fresh instances.
 */
export function createKhatmaTheme(
  mode: ThemeMode = 'light',
  opts: KhatmaThemeOptions = {},
): Theme {
  const t = TOKENS[mode];

  const custom: CustomThemeTokens = {
    surfaceSunken: t.surfaceSunken,
    emeraldSoft: t.emeraldSoft,
    gold: t.gold,
    goldSoft: t.goldSoft,
    goldInk: t.goldInk,
    wird: t.wird,
    wirdSoft: t.wirdSoft,
    wirdInk: t.wirdInk,
    coverage: t.coverage,
    coverageSoft: t.coverageSoft,
    coverageInk: t.coverageInk,
    coverageOn: t.coverageOn,
    heroInk: t.heroInk,
    onEmerald: t.onEmerald,
    cellRem: t.cellRem,
    tabActiveBg: t.tabActiveBg,
    tabActiveInk: t.tabActiveInk,
    tabIdle: t.tabIdle,
    readerBg: t.readerBg,
    medalCenter: t.medalCenter,
    surahBandInk: t.surahBandInk,
    heroGrad: t.heroGrad,
    wirdHeroGrad: t.wirdHeroGrad,
    wirdCardBg: t.wirdCardBg,
    wirdHeroGlow: t.wirdHeroGlow,
    wirdHeroShimmer: t.wirdHeroShimmer,
    goldCardBg: t.goldCardBg,
    heroGlow: t.heroGlow,
    heroPill: t.heroPill,
    heroPillBorder: t.heroPillBorder,
    heroShimmer: t.heroShimmer,
    heroOrnament: t.heroOrnament,
    heroOrnamentMask: `url("${rosetteUrl}")`,
    canvasGlow: t.canvasGlow,
    cardShadow: t.cardShadow,
    floatShadow: t.floatShadow,
    btnShadow: t.btnShadow,
    goldBtnShadow: t.goldBtnShadow,
    dockBg: t.dockBg,
    ribbonGrad: t.ribbonGrad,
    ribbonWirdGrad: t.ribbonWirdGrad,
    ribbonGoldGrad: t.ribbonGoldGrad,
    goldBtnGrad: t.goldBtnGrad,
    roundFinishGrad: t.roundFinishGrad,
    ayahGlowTop: t.ayahGlowTop,
    ayahGlowBottom: t.ayahGlowBottom,
    pageEdgePaper: t.pageEdgePaper,
    pageEdgeLine: t.pageEdgeLine,
    pageSpineShade: t.pageSpineShade,
    cardBg: cardGradient(mode, opts.cardStrength ?? 'subtle', opts.cardAngle ?? 160),
    primaryBtnGradient: primaryBtnGradient(mode),
    medals: MEDALS[mode],
    radii: RADII,
    motion: MOTION,
  };

  return createTheme({
    // RTL is the app's only direction (Arabic). Pairs with the stylis RTL
    // Emotion cache in rtlCache.ts and `dir="rtl"` set by AppThemeProvider.
    direction: 'rtl',

    custom,

    palette: {
      // `mode` alone makes MUI internals (dialogs, menus, hover/disabled
      // overlays, form controls) resolve dark-correct defaults.
      mode,
      primary: {
        main: t.emerald,
        dark: t.emerald2,
        contrastText: t.onEmerald,
      },
      // Gold accent surfaces carry dark ink text in light mode (the accent is
      // bright); in dark mode the near-black onEmerald keeps it legible on the
      // still-bright gold.
      secondary: {
        main: t.gold,
        contrastText: mode === 'light' ? t.ink : t.onEmerald,
      },
      success: {
        main: t.success,
        dark: t.successStrong,
        contrastText: t.onEmerald,
      },
      // Warning amber remains distinct from the lighter gold accent.
      warning: {
        main: t.warn,
        dark: t.warnStrong,
        contrastText: t.onEmerald,
      },
      error: { main: t.danger, contrastText: t.onEmerald },
      background: {
        default: t.bg,
        paper: t.surface,
      },
      text: {
        primary: t.ink,
        secondary: t.muted,
      },
      divider: t.border,
    },

    typography: {
      // Keep the established stack via the CSS variable (its value is
      // FONTS.ui, defined once in globalStyles.ts); the refresh does not
      // change fonts.
      fontFamily: 'var(--font-ui)',
      fontWeightRegular: 400,
      fontWeightMedium: 500,
      fontWeightBold: 700,
      // App type scale. Display weight is 800 for page and hero titles; card
      // titles step down so a screen has one loud line, not five. Roomier
      // body line heights support senior reading comfort.
      h1: { fontSize: '1.875rem', lineHeight: 1.2, fontWeight: 800 },
      h2: { fontSize: '1.5rem', lineHeight: 1.3, fontWeight: 800 },
      h3: { fontSize: '1.125rem', lineHeight: 1.45, fontWeight: 800 },
      subtitle1: { fontSize: '1.0625rem', lineHeight: 1.5, fontWeight: 700 },
      body1: { fontSize: '1rem', lineHeight: 1.65 },
      body2: { fontSize: '0.875rem', lineHeight: 1.55 },
      caption: { fontSize: '0.75rem', lineHeight: 1.4 },
    },

    // Common radius = the button radius. Cards/pills that differ are
    // overridden per-component from `custom.radii`.
    shape: { borderRadius: RADII.button },

    // Compact 4px spacing unit used throughout the app.
    spacing: 4,

    // App responsive breakpoints; current layouts use md and lg.
    breakpoints: {
      values: { xs: 0, sm: 640, md: 768, lg: 1024, xl: 1280 },
    },

    // Shared primitive defaults. These keep page-level components from
    // repeating radius, spacing, disabled, and surface treatments.
    components: {
      // Keep Paper surfaces exactly on the `surface` token: MUI's dark-mode
      // elevation overlay would otherwise lighten dialogs and menus.
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
        },
      },
      MuiButtonBase: {
        styleOverrides: {
          root: {
            // Every pressable gives a little under the finger.
            transition: `transform ${MOTION.quick} ${MOTION.easing}`,
            '&:active:not(.Mui-disabled)': { transform: 'scale(.975)' },
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 700,
            letterSpacing: 0,
            // Senior-friendly touch target for regular buttons; dense rows use
            // size="small", hero CTAs use size="large".
            minHeight: 44,
            '&.Mui-disabled': { opacity: 0.5 },
          },
          sizeSmall: { minHeight: 36 },
          sizeLarge: {
            minHeight: 56,
            paddingBlock: 16,
            fontSize: '1.0625rem',
            borderRadius: RADII.cardSm,
          },
          outlined: { borderColor: t.border, backgroundColor: t.surface },
        },
        variants: [
          {
            props: { variant: 'contained', color: 'primary' },
            style: {
              background: custom.primaryBtnGradient,
              boxShadow: custom.btnShadow,
              '&:hover': { boxShadow: custom.btnShadow },
            },
          },
        ],
      },
      MuiIconButton: {
        styleOverrides: {
          root: { color: t.muted },
        },
      },
      MuiCard: {
        defaultProps: { variant: 'outlined' },
        styleOverrides: {
          root: {
            borderColor: t.border,
            borderRadius: RADII.card,
            // The tweakable card gradient over the solid surface fallback.
            // Split into color+image so MuiPaper's backgroundImage reset can
            // never race the gradient.
            backgroundColor: t.surface,
            backgroundImage: custom.cardBg.startsWith('linear-gradient')
              ? custom.cardBg
              : 'none',
            boxShadow: custom.cardShadow,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: RADII.card,
            backgroundColor: t.surface,
            backgroundImage: custom.cardBg.startsWith('linear-gradient')
              ? custom.cardBg
              : 'none',
            boxShadow: custom.floatShadow,
          },
        },
      },
      MuiBackdrop: {
        styleOverrides: {
          root: {
            // A tinted veil with a touch of blur keeps the screen behind a
            // sheet present without competing with it.
            '&:not(.MuiBackdrop-invisible)': {
              backgroundColor: alpha(mode === 'light' ? t.ink : t.bg, 0.46),
              backdropFilter: 'blur(3px)',
            },
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: RADII.cardSm,
            border: `1px solid ${t.border}`,
            boxShadow: custom.floatShadow,
          },
        },
      },
      MuiTextField: {
        defaultProps: { size: 'small', variant: 'outlined' },
      },
      MuiFormControl: {
        defaultProps: { size: 'small' },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            backgroundColor: t.bg,
            '& .MuiOutlinedInput-notchedOutline': { borderColor: t.border },
          },
        },
      },
      MuiCheckbox: {
        defaultProps: { color: 'primary' },
      },
      MuiSlider: {
        defaultProps: { color: 'primary' },
      },
      MuiChip: {
        defaultProps: { size: 'small' },
        styleOverrides: {
          root: {
            minHeight: 24,
            height: 'auto',
            borderRadius: RADII.pill,
            fontWeight: 600,
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: {
            height: 8,
            borderRadius: RADII.pill,
            backgroundColor: t.cellRem,
          },
          bar: { borderRadius: RADII.pill },
        },
      },
      MuiAvatar: {
        styleOverrides: {
          root: {
            backgroundColor: custom.emeraldSoft,
            color: custom.tabActiveInk,
            fontWeight: 700,
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: { borderRadius: RADII.pill, fontSize: '0.75rem' },
        },
      },
    },
  });
}
