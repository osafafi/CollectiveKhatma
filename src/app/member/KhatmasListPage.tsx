import { useState } from 'react';
import { Grid, Stack, Typography } from '@mui/material';
import {
  selectAssignmentsListener,
  selectKhatmas,
  selectKhatmasListener,
  selectRoster,
  useAppSelector,
} from '@/app/store';
import { ErrorState, KhatmaSkeleton } from '@/components/feedback';
import {
  KhatmaSeriesArtwork,
  CollapsibleCard,
  StatusChip,
  SurfaceCard,
} from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import { seriesTitle } from '@/domain/series';
import type { Khatma } from '@/domain/types';
import { isKhatma, isWird, memberBelongsToWird } from '@/domain/wird';
import { formatCompletedDate } from './khatma/formatting';
import { TodayCard } from './home/TodayCards';
import { TodaySummary } from './home/TodaySummary';
import { useMemberToday } from './home/useMemberToday';
import { MemberHero } from './MemberHero';
import { useMemberIdentity } from './memberIdentityContext';

/**
 * Member `#/khatmas`, the "today" screen: the hero says what waits, the first
 * series still waiting is the featured card with the read button, and every
 * other active series is a compact row under it.
 */
export function KhatmasListPage() {
  const [completedOpen, setCompletedOpen] = useState(false);
  const [archivedOpen, setArchivedOpen] = useState(false);
  const { memberId, member } = useMemberIdentity();
  // A paused member cannot open their pages, so nothing offers to resume them.
  const paused = member ? !member.enabled : false;
  const khatmas = useAppSelector(selectKhatmas);
  const roster = useAppSelector(selectRoster);
  const listener = useAppSelector(selectKhatmasListener);
  const today = useMemberToday(memberId, paused);
  const completed = khatmas
    .filter(
      (khatma) =>
        isKhatma(khatma) &&
        khatma.status === 'completed' &&
        khatma.memberIds.includes(memberId),
    )
    .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
  const assignmentError = useAppSelector((state) => {
    for (const khatma of today.activeKhatmas) {
      const current = selectAssignmentsListener(state, khatma.id);
      if (current?.status === 'error') return current.error;
    }
    return null;
  });
  const archivedWirds = khatmas
    .filter(
      (series) =>
        isWird(series) &&
        series.status === 'archived' &&
        memberBelongsToWird(series, memberId),
    )
    .sort((left, right) => (right.completedAt ?? 0) - (left.completedAt ?? 0));
  const activeCount = today.items.length;

  return (
    <Stack
      component="section"
      spacing={4}
      data-react-surface="member"
      data-route="khatmas"
    >
      <MemberHero>
        <TodaySummary today={today} />
      </MemberHero>

      <Stack
        direction="row"
        spacing={2}
        sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}
      >
        <Typography component="h1" variant="h3" color="text.primary">
          {strings.member.khatmasHeading}
        </Typography>
        {activeCount > 0 ? (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{
              fontWeight: 600,
              whiteSpace: 'nowrap',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {toWesternDigits(activeCount)} {strings.member.activeCountWord}
          </Typography>
        ) : null}
      </Stack>

      {listener.status === 'error' || assignmentError ? (
        <ErrorState message={strings.member.connectionError} />
      ) : khatmas.length === 0 && listener.status !== 'ready' ? (
        <KhatmaSkeleton />
      ) : activeCount === 0 ? (
        <SurfaceCard>
          <Typography color="text.secondary">{strings.member.noKhatmas}</Typography>
        </SurfaceCard>
      ) : (
        <Grid container spacing={3}>
          {today.items.map((item, index) => {
            // Only the first series still waiting gets the big card.
            const featured = index === 0 && item.state === 'pending';
            return (
              <Grid key={item.id} size={{ xs: 12, md: featured ? 12 : 6 }}>
                <TodayCard
                  item={item}
                  memberId={memberId}
                  paused={paused}
                  featured={featured}
                  appear={index}
                />
              </Grid>
            );
          })}
        </Grid>
      )}

      {completed.length > 0 ? (
        <CollapsibleCard
          icon="history"
          title={strings.member.previousHeading}
          headingComponent="h2"
          open={completedOpen}
          onOpenChange={setCompletedOpen}
          summaryEnd={
            <Typography component="span" variant="body2" color="text.secondary">
              {toWesternDigits(completed.length)}
            </Typography>
          }
        >
          <Grid container spacing={4}>
            {completed.map((khatma, index) => (
              <Grid key={khatma.id} size={{ xs: 12, md: 6 }}>
                <CompletedKhatmaCard
                  khatma={khatma}
                  reciterName={
                    roster.find((person) => person.id === khatma.duaReciterId)?.name ??
                    strings.admin.none
                  }
                  appear={index}
                />
              </Grid>
            ))}
          </Grid>
        </CollapsibleCard>
      ) : null}

      {archivedWirds.length > 0 ? (
        <CollapsibleCard
          icon="history"
          iconTone="wird"
          title={strings.member.wirdArchivedHeading}
          headingComponent="h2"
          open={archivedOpen}
          onOpenChange={setArchivedOpen}
          summaryEnd={
            <Typography component="span" variant="body2" color="text.secondary">
              {toWesternDigits(archivedWirds.length)}
            </Typography>
          }
        >
          <Grid container spacing={4}>
            {archivedWirds.map((wird, index) => (
              <Grid key={wird.id} size={{ xs: 12, md: 6 }}>
                <ArchivedWirdCard wird={wird} appear={index} />
              </Grid>
            ))}
          </Grid>
        </CollapsibleCard>
      ) : null}
    </Stack>
  );
}

function ArchivedWirdCard({ wird, appear }: { wird: Khatma; appear: number }) {
  const title = seriesTitle(wird, toWesternDigits);
  return (
    <SurfaceCard appear={appear} sx={{ height: '100%', opacity: 0.88 }}>
      <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
        <KhatmaSeriesArtwork
          variant="avatar"
          imageName={wird.imageName}
          alt={`${strings.admin.seriesImageAlt}: ${title}`}
          size={52}
        />
        <Stack spacing={1}>
          <Typography
            component="h3"
            variant="subtitle1"
            sx={{ minWidth: 0, fontWeight: 700, overflowWrap: 'anywhere' }}
          >
            {title}
          </Typography>
          <StatusChip tone="wird" label={strings.member.wirdBadge} />
          <Typography variant="body2" color="text.secondary">
            {strings.member.wirdDaysCompleted}:{' '}
            {toWesternDigits(wird.completionCount ?? 0)}
          </Typography>
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}

/** Read-only summary of one completed khatma the member took part in. */
function CompletedKhatmaCard({
  khatma,
  reciterName,
  appear,
}: {
  khatma: Khatma;
  reciterName: string;
  appear: number;
}) {
  const title = seriesTitle(khatma, toWesternDigits);
  return (
    <SurfaceCard appear={appear} sx={{ height: '100%', opacity: 0.88 }}>
      <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
        <KhatmaSeriesArtwork
          variant="avatar"
          imageName={khatma.imageName}
          alt={`${strings.admin.seriesImageAlt}: ${title}`}
          size={52}
        />
        <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            component="h3"
            variant="subtitle1"
            sx={{ minWidth: 0, fontWeight: 700, overflowWrap: 'anywhere' }}
          >
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {strings.member.completedOn} {formatCompletedDate(khatma.completedAt)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {strings.member.du3aReciterLabel}: {reciterName}
          </Typography>
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}
