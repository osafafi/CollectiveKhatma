import { useState } from 'react';
import { shallowEqual } from 'react-redux';
import { Box, ButtonBase, Link, Stack, Typography } from '@mui/material';
import { AppIcon } from '@/components/icons';
import { WaitingList, ReaderList } from '../home/WaitingList';
import {
  selectAssignmentsForKhatma,
  selectAssignmentsListener,
  selectKhatmas,
  selectRoster,
  selectRosterListener,
  useAppSelector,
  useAssignmentsSubscription,
} from '@/app/store';
import { AdminRouteLink } from '@/app/routing/RouteLink';
import { DonutChart, QuranPageGrid, SegmentBar } from '@/components/charts';
import {
  KhatmaSeriesArtwork,
  CountUp,
  StatusChip,
  SurfaceCard,
} from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import { warningLevel } from '@/domain/distribution';

import { currentChunk, khatmaProgress, roundReaderRecords } from '@/domain/progress';
import { activeSeriesGroups, seriesTitle, type SeriesGroup } from '@/domain/series';
import type { Assignment, Khatma, Person } from '@/domain/types';
import { isKhatma, isWird } from '@/domain/wird';
import { useQuranScopeMaps, type QuranScopeMaps } from '@/app/admin/useQuranScopeMaps';
import { DistributionPlannerDialog } from '@/app/admin/distribution/DistributionPlannerDialog';

const labels = strings.admin;
function jump(id: string) {
  const target = document.getElementById(id);
  target?.focus({ preventScroll: true });
  target?.scrollIntoView?.({ block: 'start' });
}
export function AdminHomePage() {
  const khatmas = useAppSelector(selectKhatmas);
  const roster = useAppSelector(selectRoster);
  const ordinaryKhatmas = khatmas.filter(isKhatma);
  const groups = activeSeriesGroups(ordinaryKhatmas);
  const activeMembers = new Set(
    groups.flatMap((group) => group.active.flatMap((khatma) => khatma.memberIds)),
  );
  const needsHistory = roster.some(
    (person) => activeMembers.has(person.id) && person.distributionGrade === undefined,
  );
  const activeWirds = khatmas.filter(
    (series) => isWird(series) && series.status === 'active',
  );
  // Loaded once for the whole dashboard (distribution needs surah/juz maps).
  const scopeMaps = useQuranScopeMaps();

  const active = groups.flatMap((group) => group.active);
  const people = new Map(roster.map((person) => [person.id, person]));
  const ready = useAppSelector(
    (state) =>
      selectRosterListener(state).status === 'ready' &&
      active.every((k) => selectAssignmentsListener(state, k.id)?.status === 'ready'),
  );
  const assignments = useAppSelector(
    (state) =>
      Object.fromEntries(
        active.map((k) => [k.id, selectAssignmentsForKhatma(state, k.id)]),
      ),
    shallowEqual,
  );
  const rows = active.map((khatma) => {
    const list = assignments[khatma.id]!;
    return {
      khatma,
      id: khatma.id,
      title: seriesTitle(khatma, toWesternDigits),
      assignments: list,
      ...roundReaderRecords(list),
      flagged: list
        .map((a) => ({ memberId: a.memberId, level: warningLevel(a.missedStreak) }))
        .filter((f) => f.level !== 'none'),
    };
  });
  const waiting = rows.filter((row) => row.pending.length);
  const waitingCount = new Set(
    waiting.flatMap((row) => row.pending.map((record) => record.memberId)),
  ).size;
  const firstWarning = rows.find((row) => row.flagged.length);
  const stats = [
    { label: labels.waitingCount, count: waitingCount, target: 'waiting', icon: 'clock' },
    {
      label: labels.activeCount,
      count: active.length,
      target: 'health',
      icon: 'khatmas',
    },
    {
      label: labels.warningsHeading,
      count: rows.reduce((n, row) => n + row.flagged.length, 0),
      target: firstWarning ? 'health-' + firstWarning.id : 'health',
      icon: 'warning',
    },
  ] as const;
  return (
    <Stack
      component="section"
      spacing={4}
      data-react-surface="admin"
      data-route="home"
      sx={{ fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }}
    >
      {(needsHistory ? ordinaryKhatmas : [])
        .filter((khatma) => khatma.status === 'completed')
        .map((khatma) => (
          <HistorySubscription key={khatma.id} khatmaId={khatma.id} />
        ))}
      {groups.length === 0 && activeWirds.length === 0 ? (
        // Before the first khatmas snapshot this empty card also shows transiently
        // (no dedicated loading state), matching the legacy dashboard.
        <SurfaceCard>
          <Typography color="text.secondary">{strings.admin.noActive}</Typography>
        </SurfaceCard>
      ) : null}

      {active.length > 0 && (
        <>
          <SurfaceCard appear={0} sx={{ '& .MuiCardContent-root:last-child': { p: 2 } }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }}>
              {stats.map((stat) => (
                <ButtonBase
                  key={stat.label}
                  onClick={() => jump(stat.target)}
                  sx={(theme) => ({
                    flexDirection: 'column',
                    gap: 1,
                    py: 1,
                    color:
                      stat.icon === 'warning' && stat.count
                        ? 'warning.main'
                        : 'primary.main',
                    borderRadius: theme.custom.radii.cardSm + 'px',
                    '&:hover': { bgcolor: theme.custom.surfaceSunken },
                  })}
                >
                  <Stack
                    direction="row"
                    sx={{
                      alignItems: 'center',
                      gap: 1,
                      fontWeight: 800,
                      fontSize: '1.375rem',
                    }}
                  >
                    <AppIcon name={stat.icon} size={20} />
                    {ready || stat.icon === 'khatmas' ? (
                      <CountUp value={stat.count} />
                    ) : (
                      '—'
                    )}
                  </Stack>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ fontWeight: 700 }}
                  >
                    {stat.label}
                  </Typography>
                </ButtonBase>
              ))}
            </Box>
          </SurfaceCard>
          <Box id="waiting" tabIndex={-1}>
            <WaitingList
              groups={waiting}
              people={people}
              ready={ready}
              hasCompleted={rows.some((row) => row.completed.length > 0)}
            />
          </Box>
          <Typography id="health" tabIndex={-1} component="h2" variant="h3">
            {labels.healthTitle}
          </Typography>
        </>
      )}
      {groups.map((group, index) => (
        <SurfaceCard key={group.seriesId} appear={index + 2}>
          {rows
            .filter((row) => row.khatma.seriesId === group.seriesId)
            .map((row) => (
              <HealthRow key={row.id} row={row} people={people} roster={roster} />
            ))}
          <SeriesControls
            group={group}
            allKhatmas={ordinaryKhatmas}
            scopeMaps={scopeMaps}
          />
        </SurfaceCard>
      ))}
      {activeWirds.length > 0 ? (
        <SurfaceCard title={strings.member.wirdBadge} tone="wird">
          <Stack spacing={2}>
            {activeWirds.map((wird) => (
              <Stack
                key={wird.id}
                direction="row"
                spacing={2}
                useFlexGap
                sx={{ alignItems: 'center', flexWrap: 'wrap' }}
              >
                <KhatmaSeriesArtwork
                  variant="avatar"
                  imageName={wird.imageName}
                  alt={strings.admin.seriesImageAlt}
                  size={48}
                />
                <Link
                  component={AdminRouteLink}
                  to={{ name: 'khatma', id: wird.id }}
                  underline="always"
                  sx={(theme) => ({
                    flex: 1,
                    minHeight: 44,
                    display: 'flex',
                    alignItems: 'center',
                    color: theme.custom.wirdInk,
                    fontWeight: 700,
                  })}
                >
                  {seriesTitle(wird, toWesternDigits)}
                </Link>
                <StatusChip
                  tone="wird"
                  label={`${strings.member.wirdDaysCompleted}: ${toWesternDigits(wird.completionCount ?? 0)}`}
                />
              </Stack>
            ))}
          </Stack>
        </SurfaceCard>
      ) : null}
    </Stack>
  );
}

function SeriesControls({
  group,
  allKhatmas,
  scopeMaps,
}: {
  group: SeriesGroup;
  allKhatmas: readonly Khatma[];
  scopeMaps: QuranScopeMaps | null;
}) {
  const roster = useAppSelector(selectRoster);
  const memberIds = new Set(group.active.flatMap((khatma) => khatma.memberIds));
  const needsHistory = roster.some(
    (person) => memberIds.has(person.id) && person.distributionGrade === undefined,
  );
  const assignmentScope = needsHistory ? allKhatmas : group.active;
  const assignmentsByKhatma = useAppSelector(
    (state) =>
      Object.fromEntries(
        assignmentScope.map((khatma) => [
          khatma.id,
          selectAssignmentsForKhatma(state, khatma.id),
        ]),
      ),
    shallowEqual,
  );
  const assignmentsReady = useAppSelector((state) =>
    group.active.every(
      (khatma) => selectAssignmentsListener(state, khatma.id)?.status === 'ready',
    ),
  );
  const historyReady = useAppSelector((state) =>
    assignmentScope.every(
      (khatma) => selectAssignmentsListener(state, khatma.id)?.status === 'ready',
    ),
  );
  // The planner owns its triggers. Flatten only its inline launcher, leaving the portal alone.
  return (
    <Box
      sx={{
        '& > section': { p: 0, border: 0, bgcolor: 'transparent' },
        '& > section > .MuiStack-root > p:nth-of-type(-n+2):not([role])': {
          display: 'none',
        },
        '& > section > .MuiStack-root > .MuiStack-root': {
          mt: 0,
          justifyContent: 'center',
          gap: 1,
        },
        '& .MuiButton-outlined': {
          borderColor: 'transparent',
          color: 'text.secondary',
          minHeight: 44,
        },
        '& .MuiButton-contained': { minHeight: 48 },
      }}
    >
      <DistributionPlannerDialog
        group={group}
        allKhatmas={allKhatmas}
        roster={roster}
        assignmentsByKhatma={assignmentsByKhatma}
        assignmentsReady={assignmentsReady}
        historyReady={historyReady}
        scopeMaps={scopeMaps}
      />
    </Box>
  );
}

type Health = ReturnType<typeof roundReaderRecords> & {
  khatma: Khatma;
  title: string;
  assignments: readonly Assignment[];
  flagged: { memberId: string; level: ReturnType<typeof warningLevel> }[];
};
function HealthRow({
  row,
  people,
  roster,
}: {
  row: Health;
  people: ReadonlyMap<string, Person>;
  roster: readonly Person[];
}) {
  const { khatma, assignments, completed, pending, flagged } = row;
  const [detail, setDetail] = useState<'completed' | 'warnings'>();
  const progress = khatmaProgress(khatma, assignments);
  const pendingPages = assignments.reduce(
    (sum, assignment) => sum + (currentChunk(assignment)?.pages.length ?? 0),
    0,
  );
  const facts =
    `${toWesternDigits(khatma.remainingPages.length)} ${strings.admin.pagesRemaining}` +
    ` · ${strings.admin.roundWord} ${toWesternDigits(khatma.roundCount)}` +
    (khatma.lastDistributionDate
      ? ` · ${strings.admin.lastDistribution}: \u2066${khatma.lastDistributionDate}\u2069`
      : '');

  return (
    <Stack id={'health-' + khatma.id} tabIndex={-1} spacing={2}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 2 }}>
        <KhatmaSeriesArtwork
          variant="avatar"
          imageName={khatma.imageName}
          alt=""
          size={44}
        />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Link
            component={AdminRouteLink}
            to={{ name: 'khatma', id: khatma.id }}
            underline="hover"
            sx={{ display: 'flex', alignItems: 'center', minHeight: 44, fontWeight: 800 }}
          >
            {row.title}
          </Link>
          <Typography variant="body2" color="text.secondary">
            {facts}
          </Typography>
        </Box>
        <DonutChart percent={progress.percent} size={64} />
      </Stack>
      <SegmentBar
        segments={[
          {
            value: progress.donePages,
            color: 'primary',
            label: strings.admin.legendDone,
          },
          {
            value: pendingPages,
            color: 'accent',
            label: strings.admin.legendPending,
          },
          {
            value: khatma.remainingPages.length,
            color: 'neutral',
            label: strings.admin.legendRemaining,
          },
        ]}
      />

      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <StatusChip
          icon={<AppIcon name="clock" size={16} />}
          label={toWesternDigits(pending.length)}
          aria-label={
            labels.pendingHeading + ' (' + toWesternDigits(pending.length) + ')'
          }
          onClick={pending.length ? () => jump('waiting-' + khatma.id) : undefined}
          sx={{ height: 44 }}
        />
        {(['completed', 'warnings'] as const).map((kind) => {
          const done = kind === 'completed';
          const count = done ? completed.length : flagged.length;
          const label = done ? labels.completedPagesHeading : labels.warningsHeading;
          return (
            <StatusChip
              key={kind}
              tone={done ? 'success' : count ? 'warning' : 'neutral'}
              icon={<AppIcon name={done ? 'check' : 'warning'} size={17} />}
              aria-expanded={detail === kind}
              aria-label={label + ' (' + toWesternDigits(count) + ')'}
              label={
                <>
                  {toWesternDigits(count)}{' '}
                  <AppIcon
                    name={detail === kind ? 'chevron-up' : 'chevron-down'}
                    size={14}
                  />
                </>
              }
              onClick={() => setDetail(detail === kind ? undefined : kind)}
              sx={{ height: 44 }}
            />
          );
        })}
      </Stack>
      {detail === 'completed' &&
        (completed.length ? (
          <ReaderList records={completed} people={people} />
        ) : (
          <Typography variant="body2">{strings.feedback.empty}</Typography>
        ))}
      {detail === 'warnings' && (
        <Stack direction="row" sx={{ gap: 2, flexWrap: 'wrap' }}>
          {!flagged.length && (
            <Typography variant="body2">{strings.feedback.empty}</Typography>
          )}
          {flagged.map(({ memberId, level }) => (
            <StatusChip
              key={memberId}
              tone={level === 'red' ? 'danger' : 'warning'}
              icon={<AppIcon name="warning" size={16} />}
              label={
                (people.get(memberId)?.name ?? memberId) +
                ' · ' +
                (level === 'red' ? labels.warningRedWord : labels.warningYellowWord)
              }
            />
          ))}
        </Stack>
      )}
      <Box
        sx={{
          '& .MuiAccordionSummary-root[aria-expanded="false"] .MuiTypography-caption': {
            display: 'none',
          },
        }}
      >
        <QuranPageGrid khatma={khatma} assignments={assignments} roster={roster} />
      </Box>
    </Stack>
  );
}
function HistorySubscription({ khatmaId }: { khatmaId: string }) {
  useAssignmentsSubscription(khatmaId);
  return null;
}
