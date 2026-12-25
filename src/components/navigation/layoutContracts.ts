/**
 * Responsive nav values shared by the implementation and layout tests. On
 * phones the bar is a floating dock: inset from the screen edges, lifted off
 * the bottom, with fully rounded corners.
 */
export const appNavLayout = {
  mobile: {
    insetInline: 12,
    // Avoid iOS 26 WebKit's intermittent `position: fixed; bottom: 0`
    // viewport bug. Anchor the dock's top to the dynamic viewport edge, then
    // lift it by its own height plus the gap that makes it float. On a phone
    // with a home indicator the gap grows to keep the dock clear of it.
    top: '100dvh',
    transform:
      'translateY(calc(-100% - max(10px, env(safe-area-inset-bottom, 0px) - 6px)))',
    maxListWidth: 520,
    flexDirection: 'row',
    minTargetHeight: '3.5rem',
    // Pinned (its natural height) so other fixed layers can stack above it.
    barBlockSize: '4.25rem',
    /** The gliding pill behind the active tab's icon. */
    pillInlineSize: 60,
    pillBlockSize: 34,
    pillTop: 7,
  },
  desktop: {
    insetInlineStart: 0,
    top: 0,
    height: '100%',
    railWidth: 96,
    flexDirection: 'column',
  },
} as const;

/**
 * The recitation dock: a zero-height sticky layer at the top of the reading
 * area. Its control floats at the top-left (RTL inline end) — away from the
 * page nav and the tab bar at the bottom, where the play button used to catch
 * taps meant for the next page. At rest it hangs flush under the reader's
 * header, beside the surah tab; once stuck it rides `top` below the screen
 * edge. It never takes room in the flow.
 */
export const recitationDockLayout = {
  top: 'calc(env(safe-area-inset-top, 0px) + 8px)',
  buttonSize: 48,
  barMinHeight: 64,
} as const;

/** Responsive shell contracts shared by the implementation and layout tests. */
export const appShellFrameSx = {
  paddingInlineStart: { lg: '96px' },
} as const;

export const appShellContentSx = {
  mx: 'auto',
  width: '100%',
  px: 4,
  pt: 4,
  // Clear the floating dock on mobile; relax once it becomes a rail.
  pb: { xs: 30, lg: 8 },
} as const;

/**
 * Cancels {@link appShellContentSx}'s padding so a hero header bleeds
 * edge-to-edge at the top of a routed page (mirror of `px`/`pt` above).
 */
export const heroBleedSx = {
  mx: -4,
  mt: -4,
} as const;
