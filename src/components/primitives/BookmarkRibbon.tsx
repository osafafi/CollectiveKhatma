import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import { mergeSx } from './mergeSx';

export type BookmarkRibbonTone = 'emerald' | 'wird' | 'gold';

export interface BookmarkRibbonProps {
  tone?: BookmarkRibbonTone;
  sx?: SxProps<Theme>;
}

/**
 * The silk bookmark: a short ribbon with a swallow-tail end, hanging over the
 * top edge of the card that holds the member's place. Decoration only. Its
 * parent must be `position: relative`.
 */
export function BookmarkRibbon({ tone = 'emerald', sx }: BookmarkRibbonProps) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      data-ribbon={tone}
      sx={mergeSx(
        (theme) => ({
          position: 'absolute',
          top: 0,
          insetInlineEnd: 22,
          width: 20,
          height: 38,
          zIndex: 1,
          background:
            tone === 'wird'
              ? theme.custom.ribbonWirdGrad
              : tone === 'gold'
                ? theme.custom.ribbonGoldGrad
                : theme.custom.ribbonGrad,
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 76%, 0 100%)',
          filter: 'drop-shadow(0 2px 2px rgba(0,0,0,.18))',
          transformOrigin: 'top center',
          animation: `ribbonDrop ${theme.custom.motion.base} ${theme.custom.motion.spring} both`,
          animationDelay: '0.18s',
          pointerEvents: 'none',
        }),
        sx,
      )}
    />
  );
}
