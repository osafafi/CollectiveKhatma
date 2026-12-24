import { Box, Stack, Typography } from '@mui/material';
import {
  AppButton,
  CountUp,
  KhatmaSeriesArtwork,
  appearSx,
} from '@/components/primitives';
import { mergeSx } from '@/components/primitives/mergeSx';
import { toWesternDigits } from '@/content/quran/symbols';
import { strings } from '@/content/strings.ar';
import { khatmaSummary } from '@/domain/khatmaSummary';
import { seriesTitle } from '@/domain/series';
import type { Khatma } from '@/domain/types';

const DUA_HEADING_ID = 'khatma-completion-dua';
/** Side of the two squares whose overlap draws the eight-pointed star. */
const STAR_SQUARE = 104;
/** The star's full span: a square's diagonal, rounded up. */
const STAR_SPAN = 148;

/**
 * What the designated reciter sees when a khatma is complete: which khatma it
 * was and what the group read, then the du'a framed like a page of the mushaf,
 * and one button that puts the app back.
 */
export function KhatmaCompletionScreen({
  khatma,
  duaText,
  onDone,
}: {
  khatma: Khatma;
  duaText: string;
  onDone: () => void;
}) {
  const summary = khatmaSummary(khatma);
  const figures: readonly (readonly [label: string, value: number])[] = [
    [strings.member.completionPages, summary.pages],
    [strings.member.completionReaders, summary.readers],
    // A khatma that every page of has been read stays open until the next
    // distribution closes it, and has no length to state until then.
    summary.days !== undefined
      ? [strings.member.completionDays, summary.days]
      : [strings.member.completionRounds, summary.rounds],
  ];

  return (
    <Box
      component="main"
      data-react-surface="member"
      data-route="completion"
      sx={{ minHeight: '100dvh', display: 'flex', justifyContent: 'center' }}
    >
      <Stack sx={{ width: '100%', maxWidth: 576 }}>
        <Box
          sx={(theme) => ({
            position: 'relative',
            overflow: 'hidden',
            mt: { xs: 0, sm: 6 },
            px: 5,
            pt: `calc(env(safe-area-inset-top, 0px) + ${theme.spacing(7)})`,
            pb: 7,
            background: theme.custom.heroGrad,
            color: theme.custom.heroInk,
            borderRadius: {
              xs: `0 0 ${theme.custom.radii.hero}px ${theme.custom.radii.hero}px`,
              sm: `${theme.custom.radii.card}px`,
            },
          })}
        >
          <Box
            aria-hidden="true"
            sx={(theme) => ({
              position: 'absolute',
              inset: 0,
              background: theme.custom.heroGlow,
              pointerEvents: 'none',
            })}
          />
          <Stack
            spacing={4}
            sx={mergeSx(
              { position: 'relative', alignItems: 'center', textAlign: 'center' },
              appearSx(0),
            )}
          >
            <CompletionEmblem imageName={khatma.imageName} />
            <Typography component="h1" variant="h2" sx={{ color: 'inherit' }}>
              {strings.member.khatmaComplete}
            </Typography>
            {/* The screen can open days after the khatma closed, and a reciter
                may be in several series, so it says which khatma this is. */}
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                {seriesTitle(khatma, toWesternDigits)}
              </Typography>
              {khatma.completedAt !== undefined ? (
                <Typography variant="body2" sx={{ opacity: 0.85 }}>
                  {strings.member.completedOn} {formatCompletionDate(khatma.completedAt)}
                </Typography>
              ) : null}
            </Box>
            <Box
              component="dl"
              sx={{
                m: 0,
                width: '100%',
                display: 'grid',
                gridTemplateColumns: `repeat(${figures.length}, minmax(0, 1fr))`,
                gap: 2,
              }}
            >
              {figures.map(([label, value]) => (
                <Box
                  key={label}
                  sx={(theme) => ({
                    display: 'flex',
                    flexDirection: 'column-reverse',
                    alignItems: 'center',
                    px: 1,
                    py: 2.5,
                    borderRadius: `${theme.custom.radii.cardSm}px`,
                    bgcolor: theme.custom.heroPill,
                    border: `1px solid ${theme.custom.heroPillBorder}`,
                  })}
                >
                  <Typography
                    component="dt"
                    sx={{ fontSize: '0.8125rem', opacity: 0.85 }}
                  >
                    {label}
                  </Typography>
                  <Typography
                    component="dd"
                    sx={{
                      m: 0,
                      fontSize: '1.5rem',
                      fontWeight: 800,
                      lineHeight: 1.3,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    <CountUp value={value} />
                  </Typography>
                </Box>
              ))}
            </Box>
          </Stack>
        </Box>

        <Stack spacing={5} sx={{ flex: 1, px: 4, pt: 8, pb: 6 }}>
          <Box
            component="section"
            aria-labelledby={DUA_HEADING_ID}
            sx={mergeSx(
              (theme) => ({
                position: 'relative',
                p: 1.5,
                border: `1px solid ${theme.custom.gold}`,
                borderRadius: `${theme.custom.radii.card}px`,
                bgcolor: 'background.paper',
                boxShadow: theme.custom.cardShadow,
              }),
              appearSx(1),
            )}
          >
            {/* The heading sits on the frame's top rule, as a surah title
                sits on its band. */}
            <Box
              sx={{
                position: 'absolute',
                top: 0,
                insetInline: 0,
                display: 'flex',
                justifyContent: 'center',
                transform: 'translateY(-50%)',
              }}
            >
              <Typography
                id={DUA_HEADING_ID}
                component="h2"
                sx={(theme) => ({
                  minHeight: 36,
                  display: 'inline-flex',
                  alignItems: 'center',
                  px: 5,
                  border: `1px solid ${theme.custom.gold}`,
                  borderRadius: `${theme.custom.radii.pill}px`,
                  bgcolor: theme.custom.goldSoft,
                  color: theme.custom.goldInk,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                })}
              >
                {strings.member.du3aHeading}
              </Typography>
            </Box>
            <Stack
              spacing={2}
              sx={(theme) => ({
                px: 4,
                pt: 8,
                pb: 5,
                border: `1px solid ${theme.custom.pageEdgeLine}`,
                borderRadius: `${theme.custom.radii.cardSm}px`,
                textAlign: 'center',
              })}
            >
              <Typography variant="body2" color="text.secondary">
                {strings.member.completionReciterNote}
              </Typography>
              <Box
                component="p"
                className="quran-text"
                sx={{
                  m: 0,
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  textAlign: 'center',
                }}
              >
                {duaText}
              </Box>
            </Stack>
          </Box>

          <AppButton hero onClick={onDone} sx={appearSx(2)}>
            {strings.common.done}
          </AppButton>
        </Stack>
      </Stack>
    </Box>
  );
}

/** The khatma's artwork set in an eight-pointed star, drawn by two squares. */
function CompletionEmblem({ imageName }: { imageName: string | undefined }) {
  return (
    <Box
      aria-hidden="true"
      sx={(theme) => ({
        position: 'relative',
        width: STAR_SPAN,
        height: STAR_SPAN,
        display: 'grid',
        placeItems: 'center',
        animation: `floaty ${theme.custom.motion.floaty} ${theme.custom.motion.easingSoft} infinite`,
      })}
    >
      {[0, 45].map((turn) => (
        <Box
          key={turn}
          sx={(theme) => ({
            position: 'absolute',
            width: STAR_SQUARE,
            height: STAR_SQUARE,
            transform: `rotate(${turn}deg)`,
            border: `1px solid ${theme.custom.gold}`,
            borderRadius: `${theme.custom.radii.ayah}px`,
            bgcolor: theme.custom.heroPill,
          })}
        />
      ))}
      <Box
        sx={(theme) => ({
          position: 'relative',
          lineHeight: 0,
          border: `2px solid ${theme.custom.gold}`,
          borderRadius: `${theme.custom.radii.cardSm + 2}px`,
        })}
      >
        <KhatmaSeriesArtwork variant="avatar" imageName={imageName} alt="" size={60} />
      </Box>
    </Box>
  );
}

/** e.g. "18 ديسمبر 2026" in the member's own timezone, with Western digits. */
function formatCompletionDate(completedAt: number): string {
  return new Intl.DateTimeFormat('ar-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(completedAt);
}
