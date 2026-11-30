import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { Box, Stack } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { memberHash } from '@/app/routing/routes';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import { NO_READING_PLACE, type ReadingPlace } from '@/domain/readingPlace';

/**
 * Gold khatma page tiles (mock 2a), or blue tiles for a daily Wird. Each
 * tile links straight to the assigned reader on its page. Plain anchors rather
 * than ButtonBase, which would reset the app's global keyboard focus ring.
 *
 * With the member's `place` on this device, pages they turned past are greyed
 * out with a check, and the page they last had open carries a thick border,
 * so nobody has to remember where they stopped.
 */
export function AssignedPageTiles({
  khatmaId,
  pages,
  tone = 'gold',
  place = NO_READING_PLACE,
}: {
  khatmaId: string;
  pages: readonly number[];
  tone?: 'gold' | 'wird';
  place?: ReadingPlace;
}) {
  const read = new Set(place.readPages);
  return (
    <Stack
      component="ul"
      direction="row"
      spacing={2}
      useFlexGap
      aria-label={strings.reader.assignedPages}
      sx={{ flexWrap: 'wrap', listStyle: 'none', m: 0, p: 0 }}
    >
      {pages.map((page) => {
        const here = page === place.lastPage;
        const done = !here && read.has(page);
        const state = here
          ? `، ${strings.reader.stoppedHere}`
          : done
            ? `، ${strings.reader.pageAlreadyRead}`
            : '';
        return (
          <li key={page}>
            <Box
              component="a"
              href={memberHash.khatmaRead(khatmaId, page)}
              aria-label={`${strings.reader.readPage} ${toWesternDigits(page)}${state}`}
              data-page-state={here ? 'here' : done ? 'read' : undefined}
              sx={(theme) => {
                const accent = tone === 'wird' ? theme.custom.wird : theme.custom.gold;
                const mark =
                  tone === 'wird' ? theme.custom.wird : theme.palette.primary.main;
                return {
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 0.5,
                  minWidth: 52,
                  // A thicker border eats into the padding, so every tile keeps
                  // one size.
                  px: here ? 1 : 1.5,
                  py: here ? 1.5 : 2,
                  textAlign: 'center',
                  textDecoration: 'none',
                  fontSize: '1.125rem',
                  fontWeight: here ? 800 : 700,
                  fontVariantNumeric: 'tabular-nums',
                  color: done
                    ? theme.palette.text.secondary
                    : tone === 'wird'
                      ? theme.custom.wirdInk
                      : theme.custom.goldInk,
                  bgcolor: done
                    ? theme.palette.action.selected
                    : tone === 'wird'
                      ? theme.custom.wirdSoft
                      : theme.custom.goldSoft,
                  border: here
                    ? `3px solid ${mark}`
                    : `1px solid ${done ? theme.palette.divider : alpha(accent, 0.35)}`,
                  borderRadius: `${theme.custom.radii.button}px`,
                  transition: theme.transitions.create('border-color'),
                  '&:hover, &:active': {
                    borderColor: here ? mark : accent,
                  },
                };
              }}
            >
              {done ? (
                <CheckRoundedIcon aria-hidden="true" sx={{ fontSize: '1rem' }} />
              ) : null}
              {toWesternDigits(page)}
            </Box>
          </li>
        );
      })}
    </Stack>
  );
}
