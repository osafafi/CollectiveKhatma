import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { alpha, type SxProps, type Theme } from '@mui/material/styles';
import { mergeSx } from '@/components/primitives/mergeSx';
import { heroBleedSx } from './layoutContracts';

export interface HeroHeaderProps {
  /** Small line above the title (greeting / section label). */
  eyebrow?: ReactNode;
  title: ReactNode;
  /**
   * Semantic element for the title. Defaults to a plain div so pages keep
   * owning their `h1`; pass `h1` when the hero IS the page heading.
   */
  titleComponent?: 'h1' | 'div';
  /** Floating avatar chip content (initials/emoji) rendered before the texts. */
  avatar?: ReactNode;
  /**
   * `chip` (default) wraps the avatar in the frosted pill; `plain` renders the
   * node as-is (e.g. khatma cover art) with only the float.
   */
  avatarVariant?: 'chip' | 'plain';
  /** Inline-start navigation before the avatar. */
  leading?: ReactNode;
  titleSx?: SxProps<Theme>;
  /** Action slot at the inline-end (bell button, count pill). */
  action?: ReactNode;
  /** Extra hero row(s) below the title: summary line, search field, jump pills. */
  children?: ReactNode;
  /** Tighter padding for reader chrome. */
  compact?: boolean;
  /** `wird` marks the daily Wird with a blue hero. */
  tone?: 'emerald' | 'wird';
  sx?: SxProps<Theme>;
}

/** Edge length of the rosette; most of it hangs outside the hero's corner. */
const ROSETTE_SIZE = 248;

/**
 * The app's hero: a deep jewel gradient with a warm glow and the illuminated
 * corner — an oversized eight-point rosette cropped into the far top corner,
 * drawn in fine lines and turning too slowly to notice. Pure chrome:
 * everything it shows comes in through props, so member/admin apps supply
 * identity and actions from their own layers. Bleeds edge-to-edge over the
 * shell's content padding on mobile and becomes a fully-rounded banner on the
 * desktop-rail layout.
 */
export function HeroHeader({
  eyebrow,
  title,
  titleComponent = 'div',
  avatar,
  avatarVariant = 'chip',
  leading,
  titleSx,
  action,
  children,
  compact = false,
  tone = 'emerald',
  sx,
}: HeroHeaderProps) {
  return (
    <Box
      data-hero={tone}
      sx={mergeSx(
        (theme) => ({
          // Doubled selector: a hero that is the first child of a spaced Stack
          // must still cancel the shell padding (Stack zeroes child margins).
          '&&': heroBleedSx,
          position: 'relative',
          overflow: 'hidden',
          background: tone === 'wird' ? theme.custom.wirdHeroGrad : theme.custom.heroGrad,
          color: theme.custom.heroInk,
          '& :focus-visible': { outlineColor: theme.custom.heroInk },
          px: 5,
          pt: compact ? 3.5 : 5,
          pb: compact ? 4 : 6,
          borderRadius: {
            xs: `0 0 ${theme.custom.radii.hero}px ${theme.custom.radii.hero}px`,
            lg: `${theme.custom.radii.card}px`,
          },
          // A gold hairline under the curve, like the edge of a bound page.
          boxShadow: `inset 0 -1px 0 ${alpha(theme.custom.gold, 0.42)}, ${theme.custom.cardShadow}`,
        }),
        sx,
      )}
    >
      <Box
        aria-hidden="true"
        data-hero-glow=""
        sx={(theme) => ({
          position: 'absolute',
          inset: 0,
          background: tone === 'wird' ? theme.custom.wirdHeroGlow : theme.custom.heroGlow,
          pointerEvents: 'none',
        })}
      />
      <Box
        aria-hidden="true"
        data-hero-ornament=""
        sx={(theme) => ({
          position: 'absolute',
          top: -ROSETTE_SIZE * 0.42,
          insetInlineEnd: -ROSETTE_SIZE * 0.3,
          width: ROSETTE_SIZE,
          height: ROSETTE_SIZE,
          bgcolor: theme.custom.heroOrnament,
          maskImage: theme.custom.heroOrnamentMask,
          WebkitMaskImage: theme.custom.heroOrnamentMask,
          maskSize: 'contain',
          WebkitMaskSize: 'contain',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat',
          animation: `rosetteDrift ${theme.custom.motion.drift} linear infinite`,
          pointerEvents: 'none',
        })}
      />
      <Stack
        direction="row"
        sx={{
          position: 'relative',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 3,
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', gap: 3, minWidth: 0 }}>
          {leading}
          {avatar ? (
            <Box
              aria-hidden="true"
              sx={(theme) => ({
                flex: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                animation: `floaty ${theme.custom.motion.floaty} ${theme.custom.motion.easingSoft} infinite`,
                ...(avatarVariant === 'chip'
                  ? {
                      width: 48,
                      height: 48,
                      borderRadius: `${theme.custom.radii.cardSm}px`,
                      bgcolor: theme.custom.heroPill,
                      border: `1px solid ${theme.custom.heroPillBorder}`,
                      fontWeight: 700,
                      fontSize: '1.25rem',
                    }
                  : null),
              })}
            >
              {avatar}
            </Box>
          ) : null}
          <Box sx={{ minWidth: 0 }}>
            {eyebrow ? (
              <Typography
                component="div"
                sx={{ fontSize: '0.8125rem', lineHeight: 1.4, opacity: 0.85 }}
              >
                {eyebrow}
              </Typography>
            ) : null}
            <Typography
              component={titleComponent}
              variant="h2"
              sx={mergeSx({ color: 'inherit', overflowWrap: 'anywhere' }, titleSx)}
            >
              {title}
            </Typography>
          </Box>
        </Stack>
        {action ? <Box sx={{ flex: 'none' }}>{action}</Box> : null}
      </Stack>
      {children ? <Box sx={{ position: 'relative', mt: 4 }}>{children}</Box> : null}
    </Box>
  );
}
