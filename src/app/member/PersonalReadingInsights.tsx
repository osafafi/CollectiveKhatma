import { Box, Paper, Stack, Typography } from '@mui/material';
import { DonutChart } from '@/components/charts';
import { CountUp, SurfaceCard, formatPercent } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import { khatmaShieldProgress, type MemberReadingInsights } from '@/domain/progress';
import { ROUND_STREAK_GRACE_DAYS } from '@/domain/readingStreak';
import { KhatmaCountBadge, KhatmaShieldTrack } from './KhatmaShields';

/**
 * The personal Quran summary card: full-khatma counter, ring toward the next
 * khatma, achievement shields, and the reading-history tiles.
 */
export function PersonalReadingInsights({
  insights,
}: {
  insights: MemberReadingInsights;
}) {
  const rankText = `${strings.personal.topReadersLead} ${formatPercent(insights.topReaderPercent)} ${strings.personal.topReadersTail}`;
  const shields = khatmaShieldProgress(insights.lifetimePagesRead);
  const streakCaption =
    insights.roundStreak > 0 && insights.roundStreakStartedOn
      ? strings.personal.roundStreakSince.replace(
          '{date}',
          formatRoundDate(insights.roundStreakStartedOn),
        )
      : insights.roundStreakBrokenOn
        ? strings.personal.roundStreakBrokenOn.replace(
            '{date}',
            formatRoundDate(insights.roundStreakBrokenOn),
          )
        : undefined;

  return (
    <SurfaceCard
      icon="mushaf"
      title={strings.personal.quranCompletionHeading}
      titleEnd={<KhatmaCountBadge count={insights.fullKhatmas} tier={shields.current} />}
      appear={0}
    >
      <Stack
        direction="row"
        spacing={{ xs: 2, sm: 4 }}
        sx={{ alignItems: 'center', justifyContent: 'center' }}
      >
        <DonutChart
          percent={insights.nextKhatmaPercent}
          size={132}
          caption={strings.personal.quranDonutCaption.replace(
            '{count}',
            toWesternDigits(insights.fullKhatmas + 1),
          )}
        />
        <Stack spacing={2} sx={{ flex: 1, minWidth: 0 }}>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}
          >
            <Typography
              component="span"
              color="text.primary"
              sx={{
                fontSize: { xs: '2rem', sm: '2.75rem' },
                fontWeight: 800,
                lineHeight: 1,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              <CountUp value={insights.nextKhatmaPages} />
            </Typography>
            <Typography component="span" variant="body2" color="text.secondary">
              {strings.personal.quranPageTotal}
            </Typography>
          </Stack>
          <Typography component="p" variant="body2" color="text.secondary">
            {strings.personal.lifetimePagesRead.replace(
              '{count}',
              toWesternDigits(insights.lifetimePagesRead),
            )}
          </Typography>
          <Typography component="p" variant="body2" color="text.secondary">
            {rankText}
          </Typography>
        </Stack>
      </Stack>

      <KhatmaShieldTrack progress={shields} />

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(2, minmax(0, 1fr))',
            sm: 'repeat(4, minmax(0, 1fr))',
          },
          gap: { xs: 1.5, sm: 2 },
        }}
      >
        <ReadingStat
          value={insights.completedKhatmas}
          label={strings.personal.completedKhatmas}
        />
        <ReadingStat
          value={insights.pagesReadThisMonth}
          label={strings.personal.pagesThisMonth}
          tone="gold"
        />
        <ReadingStat
          value={insights.roundStreak}
          label={strings.personal.roundStreak}
          caption={streakCaption}
        />
        <ReadingStat
          value={insights.completedWirdDays}
          label={strings.personal.completedWirdDays}
          tone="gold"
        />
      </Box>
      <Typography
        component="p"
        variant="caption"
        color="text.secondary"
        sx={{ textAlign: 'center' }}
      >
        {strings.personal.roundStreakRule.replace(
          '{days}',
          toWesternDigits(ROUND_STREAK_GRACE_DAYS),
        )}
      </Typography>
    </SurfaceCard>
  );
}

/** A round's assigned calendar date, e.g. "26 سبتمبر 2026", with Western digits. */
function formatRoundDate(isoDate: string): string {
  const time = Date.parse(`${isoDate}T00:00:00Z`);
  if (!Number.isFinite(time)) return isoDate;
  return new Intl.DateTimeFormat('ar-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(time);
}

function ReadingStat({
  value,
  label,
  caption,
  tone = 'primary',
}: {
  value: number;
  label: string;
  /** Small supporting line under the label. */
  caption?: string;
  tone?: 'primary' | 'gold';
}) {
  return (
    <Paper
      component="section"
      aria-label={label}
      elevation={0}
      sx={(theme) => ({
        minHeight: { xs: 132, sm: 148 },
        p: { xs: 2, sm: 3 },
        borderRadius: `${theme.custom.radii.card}px`,
        background: theme.custom.cardBg,
        boxShadow: theme.custom.cardShadow,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 1.5,
        textAlign: 'center',
      })}
    >
      <Typography
        component="p"
        sx={(theme) => ({
          color: tone === 'gold' ? theme.custom.goldInk : theme.palette.primary.main,
          fontSize: { xs: '1.75rem', sm: '2rem' },
          fontWeight: 800,
          lineHeight: 1,
          fontVariantNumeric: 'tabular-nums',
        })}
      >
        <CountUp value={value} />
      </Typography>
      <Typography component="p" variant="body2" color="text.secondary">
        {label}
      </Typography>
      {caption ? (
        <Typography
          component="p"
          variant="caption"
          color="text.secondary"
          sx={{ mt: -0.75, opacity: 0.85 }}
        >
          {caption}
        </Typography>
      ) : null}
    </Paper>
  );
}
