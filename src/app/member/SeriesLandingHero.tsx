import type { ReactNode } from 'react';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { IconButton } from '@mui/material';
import { memberHash } from '@/app/routing/routes';
import { HeroHeader } from '@/components/navigation';
import { KhatmaSeriesArtwork } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import { seriesTitle } from '@/domain/series';
import type { Khatma } from '@/domain/types';
import { isWird } from '@/domain/wird';

/** How far the first card rides up over the hero's rounded bottom edge. */
export const SERIES_HERO_OVERLAP = 10;

/**
 * The compact hero of a khatma or Wird landing page. `overlapped` leaves room
 * under the text for the card that rides up over its bottom edge; pass `false`
 * when a see-through notice leads the page and sits below the hero instead.
 */
export function SeriesLandingHero({
  series,
  overlapped = true,
  children,
}: {
  series: Khatma;
  overlapped?: boolean;
  children: ReactNode;
}) {
  const title = seriesTitle(series, toWesternDigits);
  return (
    <HeroHeader
      compact
      tone={isWird(series) ? 'wird' : 'emerald'}
      leading={
        <IconButton
          href={memberHash.khatmas()}
          aria-label={strings.member.khatmasHeading}
          sx={({ custom }) => ({
            width: 44,
            height: 44,
            flex: 'none',
            color: custom.heroInk,
            bgcolor: custom.heroPill,
            border: '1px solid',
            borderColor: custom.heroPillBorder,
            '&:hover': { bgcolor: custom.heroPillBorder },
            '&:focus-visible': { outlineColor: custom.heroInk },
          })}
        >
          <ArrowForwardRoundedIcon />
        </IconButton>
      }
      avatar={
        <KhatmaSeriesArtwork
          variant="avatar"
          imageName={series.imageName}
          alt={strings.admin.seriesImageAlt}
          size={52}
        />
      }
      avatarVariant="plain"
      title={title}
      titleComponent="h1"
      titleSx={({ typography }) => ({
        fontSize: title.length > 18 ? typography.h3.fontSize : typography.h2.fontSize,
        // A name with no space to break at still has to stay inside the hero.
        overflowWrap: 'anywhere',
        textWrap: 'balance',
        display: '-webkit-box',
        WebkitBoxOrient: 'vertical',
        WebkitLineClamp: 2,
        overflow: 'hidden',
      })}
      sx={{ px: 4, pb: overlapped ? SERIES_HERO_OVERLAP + 3 : 5 }}
    >
      {children}
    </HeroHeader>
  );
}
