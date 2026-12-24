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

export function SeriesLandingHero({
  series,
  children,
}: {
  series: Khatma;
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
        overflowWrap: 'normal',
        textWrap: 'balance',
        display: '-webkit-box',
        WebkitBoxOrient: 'vertical',
        WebkitLineClamp: 2,
        overflow: 'hidden',
      })}
      sx={{ px: 4, pb: 13 }}
    >
      {children}
    </HeroHeader>
  );
}
