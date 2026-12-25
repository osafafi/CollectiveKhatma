import { Box, Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import type { ShellTab } from './types';
import { NavIcon } from './NavIcon';
import { appNavLayout } from './layoutContracts';

/**
 * Responsive primary navigation.
 *
 * - **Mobile (`< lg`)**: a floating **dock** — inset from the screen edges,
 *   lifted off the bottom, translucent with a blur so the page shows through
 *   as it scrolls underneath. It is anchored to the dynamic viewport's lower
 *   edge instead of `bottom: 0`, avoiding an iOS 26 WebKit bug after
 *   browser-toolbar or keyboard viewport changes. One pill sits behind the
 *   active tab's icon and glides to the next tab on navigation.
 * - **Desktop (`>= lg`)**: promotes to a **right-anchored vertical rail**. In
 *   RTL the physical right edge is the inline **start**, so the rail is pinned
 *   with `insetInlineStart: 0` and its inner separator is `borderInlineEnd`.
 *
 * Tabs are real `<a href="#/…">` links (via React Router `Link`), so they are
 * keyboard-accessible and drive the hash router for free; the active tab
 * carries `aria-current="page"`, bold ink and a filled icon. A `tone: 'gold'`
 * tab keeps gold ink and a soft gold pill while idle, so it never passes for
 * its neighbours, and gains a gold ring when active.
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
  const activeIndex = tabs.findIndex((tab) => tab.isActive(route));
  const activeTab = activeIndex >= 0 ? tabs[activeIndex] : undefined;
  const { mobile, desktop } = appNavLayout;

  return (
    <Box
      component="nav"
      data-app-nav=""
      aria-label={label}
      sx={(theme) => ({
        position: 'fixed',
        zIndex: 'appBar',
        borderColor: 'divider',
        borderStyle: 'solid',
        // Mobile floating dock → desktop right rail.
        insetInline: { xs: mobile.insetInline, lg: 'auto' },
        top: { xs: mobile.top, lg: desktop.top },
        bottom: 'auto',
        transform: { xs: mobile.transform, lg: 'none' },
        maxWidth: { xs: mobile.maxListWidth, lg: 'none' },
        mx: { xs: 'auto', lg: 0 },
        borderWidth: { xs: 1, lg: 0 },
        borderRadius: { xs: `${theme.custom.radii.dock}px`, lg: 0 },
        bgcolor: { xs: theme.custom.dockBg, lg: 'background.paper' },
        backdropFilter: { xs: 'blur(18px) saturate(1.6)', lg: 'none' },
        WebkitBackdropFilter: { xs: 'blur(18px) saturate(1.6)', lg: 'none' },
        boxShadow: { xs: theme.custom.floatShadow, lg: 'none' },
        insetInlineStart: { lg: desktop.insetInlineStart },
        height: { lg: desktop.height },
        width: { lg: desktop.railWidth },
        borderInlineEndWidth: { lg: '1px' },
      })}
    >
      <Box
        component="ul"
        sx={{
          position: 'relative',
          listStyle: 'none',
          m: 0,
          p: 0,
          display: 'flex',
          alignItems: 'stretch',
          // Mobile: evenly spaced row → desktop: top-aligned column.
          flexDirection: { xs: mobile.flexDirection, lg: desktop.flexDirection },
          justifyContent: { xs: 'space-around', lg: 'flex-start' },
          height: { xs: mobile.barBlockSize, lg: '100%' },
          gap: { lg: 1 },
          pt: { lg: 6 },
        }}
      >
        {activeTab ? (
          <Box
            component="li"
            role="presentation"
            aria-hidden="true"
            data-nav-pill=""
            sx={(theme) => ({
              display: { xs: 'block', lg: 'none' },
              position: 'absolute',
              top: mobile.pillTop,
              // Centered behind the active tab's icon; every tab is one equal
              // share of the row, so the offset is index × share.
              insetInlineStart: `calc(${activeIndex} * (100% / ${tabs.length}) + (100% / ${tabs.length} - ${mobile.pillInlineSize}px) / 2)`,
              width: mobile.pillInlineSize,
              height: mobile.pillBlockSize,
              borderRadius: `${theme.custom.radii.tabPill}px`,
              bgcolor:
                activeTab.tone === 'gold'
                  ? theme.custom.goldSoft
                  : theme.custom.tabActiveBg,
              boxShadow:
                activeTab.tone === 'gold'
                  ? `inset 0 0 0 1.5px ${theme.custom.gold}`
                  : 'none',
              transition: [
                `inset-inline-start ${theme.custom.motion.quick} ${theme.custom.motion.easing}`,
                `background-color ${theme.custom.motion.quick} ${theme.custom.motion.easing}`,
              ].join(', '),
              pointerEvents: 'none',
            })}
          />
        ) : null}
        {tabs.map((tab) => {
          const active = tab === activeTab;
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
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 0.5,
                  px: 1,
                  height: { xs: '100%', lg: 'auto' },
                  py: { lg: 2 },
                  minHeight: mobile.minTargetHeight,
                  borderRadius: `${theme.custom.radii.tabPill}px`,
                  fontSize: '0.75rem',
                  lineHeight: 1.3,
                  fontWeight: active ? 800 : 500,
                  color: gold
                    ? theme.custom.goldInk
                    : active
                      ? theme.custom.tabActiveInk
                      : theme.custom.tabIdle,
                  transition: `color ${theme.custom.motion.quick} ${theme.custom.motion.easing}`,
                  WebkitTapHighlightColor: 'transparent',
                })}
              >
                <Box
                  component="span"
                  data-nav-icon=""
                  sx={(theme) => ({
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: mobile.pillInlineSize,
                    height: mobile.pillBlockSize,
                    borderRadius: `${theme.custom.radii.tabPill}px`,
                    // A gold tab keeps its soft pill even while idle. The rail
                    // has no gliding pill; its active tab is tinted in place.
                    bgcolor: gold
                      ? theme.custom.goldSoft
                      : {
                          xs: 'transparent',
                          lg: active ? theme.custom.tabActiveBg : 'transparent',
                        },
                    transform: active ? 'translateY(-1px)' : 'none',
                    transition: `transform ${theme.custom.motion.quick} ${theme.custom.motion.spring}`,
                  })}
                >
                  <NavIcon name={tab.iconName} selected={active} />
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
