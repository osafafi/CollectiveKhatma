import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import { Stack, Typography } from '@mui/material';
import { NoticeBanner } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import { warningLevel } from '@/domain/distribution';
import { activeKhatmaIdsInSeries, completedInSeries } from '@/domain/series';
import type { Assignment, Khatma, Person } from '@/domain/types';
import { SERIES_HERO_OVERLAP, SeriesLandingHero } from '../SeriesLandingHero';
import { formatIsoDate } from './formatting';
import { GroupProgressCard } from './GroupProgressCard';
import { HistoryCard } from './HistoryCard';
import { MyPagesCard } from './MyPagesCard';
import { MyRoundCard } from './MyRoundCard';

interface KhatmaLandingContentProps {
  khatma: Khatma;
  allKhatmas: readonly Khatma[];
  assignments: readonly Assignment[];
  roster: readonly Person[];
  memberId: string;
  paused: boolean;
}

export function KhatmaLandingContent({
  khatma,
  allKhatmas,
  assignments,
  roster,
  memberId,
  paused,
}: KhatmaLandingContentProps) {
  const mine = assignments.find((assignment) => assignment.memberId === memberId);
  const warning = mine ? warningLevel(mine.missedStreak) : 'none';
  const history = completedInSeries(allKhatmas, khatma.seriesId);
  const activeSeriesKhatmaIds = activeKhatmaIdsInSeries(allKhatmas, khatma.seriesId);
  // A notice is see-through, so one that leads the page stays clear of the hero.
  const noticeLeads = warning !== 'none' || paused;

  return (
    <Stack component="section" data-react-surface="member" data-route="khatma">
      <SeriesLandingHero series={khatma} overlapped={!noticeLeads}>
        <RoundLine khatma={khatma} />
      </SeriesLandingHero>

      {/* Cards overlap the hero's rounded bottom edge, per mock 2a. */}
      <Stack
        spacing={4}
        sx={{
          mt: noticeLeads ? 4 : -SERIES_HERO_OVERLAP,
          position: 'relative',
          zIndex: 1,
        }}
      >
        {warning !== 'none' ? (
          <NoticeBanner
            icon={<WarningAmberRoundedIcon fontSize="inherit" />}
            tone={warning === 'red' ? 'danger' : 'warning'}
          >
            {strings.member.warningNote}
          </NoticeBanner>
        ) : null}

        {paused ? (
          <NoticeBanner tone="primary" sx={{ textAlign: 'center' }}>
            {strings.member.pausedNote}
          </NoticeBanner>
        ) : mine ? (
          <MyRoundCard
            khatma={khatma}
            assignment={mine}
            memberId={memberId}
            activeSeriesKhatmaIds={activeSeriesKhatmaIds}
          />
        ) : null}

        {mine ? <MyPagesCard assignment={mine} /> : null}

        <GroupProgressCard khatma={khatma} assignments={assignments} roster={roster} />

        {history.length > 0 ? <HistoryCard khatmas={history} /> : null}
      </Stack>
    </Stack>
  );
}

function RoundLine({ khatma }: { khatma: Khatma }) {
  return (
    <Typography variant="body2" sx={{ opacity: 0.85 }}>
      {strings.member.roundWord} {toWesternDigits(Math.max(1, khatma.roundCount))} ·{' '}
      {strings.member.startedWord} {formatIsoDate(khatma.createdAt)}
    </Typography>
  );
}
