/** Responsive nav values shared by the implementation and layout tests. */
export const appNavLayout = {
  mobile: {
    insetInline: 0,
    // Avoid iOS 26 WebKit's intermittent `position: fixed; bottom: 0`
    // viewport bug. Anchor the bar's top to the dynamic viewport edge, then
    // lift it by its own (safe-area-aware) height instead.
    top: '100dvh',
    transform: 'translateY(-100%)',
    borderTopWidth: '1px',
    maxListWidth: 576,
    flexDirection: 'row',
    minTargetHeight: '3.5rem',
    // Pinned (its natural height) so the recitation dock can stack above it.
    barBlockSize: '4.5rem',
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
  // Clear the fixed bottom bar on mobile; relax once it becomes a rail.
  pb: { xs: 28, lg: 8 },
} as const;

/**
 * Cancels {@link appShellContentSx}'s padding so a hero header bleeds
 * edge-to-edge at the top of a routed page (mirror of `px`/`pt` above).
 */
export const heroBleedSx = {
  mx: -4,
  mt: -4,
  mb: 0,
} as const;
