import type { ReactNode } from 'react';
import { Box, Stack } from '@mui/material';
import { AppIcon, type AppIconName } from '@/components/icons';
import { strings } from '@/content/strings.ar';
import { pagesCount } from '../khatma/formatting';
import type { MemberToday } from './useMemberToday';

/**
 * The answer to "what do I read today?", in the hero before anything else:
 * how many pages wait, whether a daily Wird waits, or that the day is done.
 * Renders nothing when there is nothing to say (no series, or between rounds).
 */
export function TodaySummary({ today }: { today: MemberToday }) {
  if (today.allDone) {
    return (
      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2 }}>
        <HeroPill icon="check-circle" gold>
          {strings.member.todayAllDone}
        </HeroPill>
      </Stack>
    );
  }
  if (today.pendingPages === 0 && today.pendingWirds === 0) return null;
  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2 }}>
      {today.pendingPages > 0 ? (
        <HeroPill icon="pages">
          <Box
            component="span"
            sx={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}
          >
            {pagesCount(today.pendingPages)}
          </Box>{' '}
          {strings.member.todayPagesWaiting}
        </HeroPill>
      ) : null}
      {today.pendingWirds > 0 ? (
        <HeroPill icon="wird">{strings.member.todayWirdWaiting}</HeroPill>
      ) : null}
    </Stack>
  );
}

/** A frosted capsule on the hero. */
function HeroPill({
  icon,
  gold = false,
  children,
}: {
  icon: AppIconName;
  gold?: boolean;
  children: ReactNode;
}) {
  return (
    <Box
      data-hero-pill=""
      sx={(theme) => ({
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.5,
        minHeight: 36,
        px: 3,
        py: 1,
        fontSize: '0.875rem',
        fontWeight: 600,
        lineHeight: 1.4,
        borderRadius: `${theme.custom.radii.round}px`,
        bgcolor: theme.custom.heroPill,
        border: `1px solid ${theme.custom.heroPillBorder}`,
        backdropFilter: 'blur(6px)',
        animation: `popIn ${theme.custom.motion.base} ${theme.custom.motion.spring} both`,
        animationDelay: '0.12s',
      })}
    >
      <AppIcon name={icon} size={18} tone={gold ? 'gold' : 'current'} selected />
      <Box component="span">{children}</Box>
    </Box>
  );
}
