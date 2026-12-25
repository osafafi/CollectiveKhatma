import { Box, Chip, type ChipProps } from '@mui/material';
import { alpha, type SxProps, type Theme } from '@mui/material/styles';
import type { ReactNode } from 'react';
import { mergeSx } from './mergeSx';

export type StatusTone =
  'neutral' | 'primary' | 'accent' | 'wird' | 'success' | 'warning' | 'danger';

export interface StatusChipProps extends Omit<ChipProps, 'color' | 'variant'> {
  tone?: StatusTone;
}

/** Text-labelled neutral/status/warning chip; color is never the sole signal. */
export function StatusChip({ tone = 'neutral', sx, ...props }: StatusChipProps) {
  return <Chip {...props} sx={mergeSx(statusSx(tone), sx)} />;
}

export interface NoticeBannerProps {
  children: ReactNode;
  icon?: ReactNode;
  tone?: StatusTone;
  role?: 'status' | 'alert' | 'note';
  sx?: SxProps<Theme>;
}

/** Tinted paused/awaiting/done/warning banner matching the legacy surfaces. */
export function NoticeBanner({
  children,
  icon,
  tone = 'primary',
  role,
  sx,
}: NoticeBannerProps) {
  const resolvedRole =
    role ?? (tone === 'warning' || tone === 'danger' ? 'alert' : 'status');
  return (
    <Box
      role={resolvedRole}
      sx={mergeSx((theme) => {
        const color = toneColor(theme, tone);
        return {
          borderRadius: `${theme.custom.radii.cardSm}px`,
          bgcolor: alpha(color, 0.1),
          border: `1px solid ${alpha(color, 0.2)}`,
          color,
          fontWeight: 600,
          lineHeight: 1.55,
          ...(icon
            ? {
                display: 'flex',
                gap: 1.5,
                alignItems: 'center',
                justifyContent: 'center',
              }
            : {}),
          px: 4,
          py: 3,
        };
      }, sx)}
    >
      {icon}
      {children}
    </Box>
  );
}

function statusSx(tone: StatusTone): SxProps<Theme> {
  return (theme) => {
    const color = toneColor(theme, tone);
    return {
      '& .MuiChip-icon': { color: 'inherit', fontSize: 'inherit' },
      borderRadius: `${theme.custom.radii.round}px`,
      '& .MuiChip-label': { paddingInline: theme.spacing(2.5) },
      // Accent and Wird badges have solid tinted surfaces, including on heroes;
      // other status tones use a translucent tint over the ambient background.
      bgcolor:
        tone === 'neutral'
          ? theme.custom.surfaceSunken
          : tone === 'accent'
            ? theme.custom.goldSoft
            : tone === 'wird'
              ? theme.custom.wirdSoft
              : alpha(color, 0.1),
      color,
      fontWeight: tone === 'warning' || tone === 'danger' ? 700 : 600,
    };
  };
}

function toneColor(theme: Theme, tone: StatusTone): string {
  switch (tone) {
    case 'primary':
      return theme.palette.primary.main;
    case 'accent':
      return theme.custom.goldInk;
    case 'wird':
      return theme.custom.wirdInk;
    case 'success':
      return theme.palette.success.dark;
    case 'warning':
      return theme.palette.warning.dark;
    case 'danger':
      return theme.palette.error.main;
    default:
      return theme.palette.text.secondary;
  }
}
