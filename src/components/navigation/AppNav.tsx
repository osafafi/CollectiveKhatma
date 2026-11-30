import { Box, Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import type { ShellTab } from './types';
import { NavIcon } from './NavIcon';
import { appNavLayout } from './layoutContracts';

/**
 * Responsive primary navigation.
 *
 * - **Mobile (`< lg`)**: a fixed full-width **bottom** bar with a top border. It
 *   uses the dynamic viewport's lower edge instead of `bottom: 0`, avoiding an
 *   iOS 26 WebKit bug after browser-toolbar or keyboard viewport changes. The
 *   `.tab-bar` retained global style adds the iOS home-indicator safe-area inset.
 * - **Desktop (`>= lg`)**: promotes to a **right-anchored vertical rail**. In RTL
 *   the physical right edge is the inline **start**, so the rail is pinned with
 *   `insetInlineStart: 0` and its inner separator is `borderInlineEnd`; the same
 *   global style drops the (now moot) safe-area inset at 1024px.
 *
 * Tabs are real `<a href="#/…">` links (via React Router `Link`), so they are
 * keyboard-accessible and drive the hash router for free; the active tab carries
 * `aria-current="page"` and the primary color, inactive tabs the muted color. A
 * `tone: 'gold'` tab keeps gold ink and a gold pill in both states, and shows
 * its active state as a gold ring around that pill.
 *
 * Generic over the app's route union so member and admin share one layout.
 */
interface AppNavProps<R> {
  readonly tabs: ReadonlyArray<ShellTab<R>>;
  readonly route: R;
  readonly toPath: (route: R) => string;
  /** Accessible name for the nav landmark (Arabic app/section name). */
  readonly label: string;
}

export function AppNav<R>({ tabs, route, toPath, label }: AppNavProps<R>) {
  return (
    <Box
      component="nav"
      className="tab-bar"
      aria-label={label}
      sx={{
        position: 'fixed',
        zIndex: 'appBar',
        bgcolor: 'background.paper',
        borderColor: 'divider',
        borderStyle: 'solid',
        borderWidth: 0,
        // Mobile bottom bar (full width, top border) → desktop right rail.
        insetInline: { xs: appNavLayout.mobile.insetInline, lg: 'auto' },
        top: { xs: appNavLayout.mobile.top, lg: appNavLayout.desktop.top },
        bottom: 'auto',
        transform: {
          xs: appNavLayout.mobile.transform,
          lg: 'none',
        },
        borderTopWidth: { xs: appNavLayout.mobile.borderTopWidth, lg: 0 },
        insetInlineStart: { lg: appNavLayout.desktop.insetInlineStart },
        height: { lg: appNavLayout.desktop.height },
        width: { lg: appNavLayout.desktop.railWidth },
        borderInlineEndWidth: { lg: '1px' },
      }}
    >
      <Box
        component="ul"
        sx={{
          listStyle: 'none',
          m: 0,
          p: 0,
          display: 'flex',
          alignItems: 'stretch',
          // Mobile: centered evenly-spaced row → desktop: top-aligned column.
          maxWidth: { xs: appNavLayout.mobile.maxListWidth, lg: 'none' },
          mx: { xs: 'auto', lg: 0 },
          flexDirection: {
            xs: appNavLayout.mobile.flexDirection,
            lg: appNavLayout.desktop.flexDirection,
          },
          justifyContent: { xs: 'space-around', lg: 'flex-start' },
          height: { xs: appNavLayout.mobile.barBlockSize, lg: '100%' },
          gap: { lg: 1 },
          pt: { lg: 6 },
        }}
      >
        {tabs.map((tab) => {
          const active = tab.isActive(route);
          const gold = tab.tone === 'gold';
          return (
            <Box component="li" key={tab.iconName} sx={{ flex: { xs: 1, lg: 'none' } }}>
              <Link
                component={RouterLink}
                to={toPath(tab.to)}
                aria-current={active ? 'page' : undefined}
                underline="none"
                color="inherit"
                sx={(theme) => ({
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1,
                  px: 2,
                  py: 2,
                  minHeight: appNavLayout.mobile.minTargetHeight,
                  fontSize: '0.75rem', // text-xs
                  fontWeight: active ? 700 : 500,
                  color: gold
                    ? theme.custom.goldInk
                    : active
                      ? theme.custom.tabActiveInk
                      : theme.custom.tabIdle,
                })}
              >
                {/* The redesign's active-tab pill sits behind the icon only. */}
                <Box
                  component="span"
                  sx={(theme) => ({
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 56,
                    height: 32,
                    borderRadius: `${theme.custom.radii.tabPill}px`,
                    bgcolor: gold
                      ? theme.custom.goldSoft
                      : active
                        ? theme.custom.tabActiveBg
                        : 'transparent',
                    // A gold tab is tinted while idle, so its active state is
                    // the ring rather than the fill.
                    boxShadow:
                      gold && active ? `inset 0 0 0 2px ${theme.custom.gold}` : 'none',
                  })}
                >
                  <NavIcon name={tab.iconName} />
                </Box>
                <Box component="span">{tab.label}</Box>
              </Link>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
