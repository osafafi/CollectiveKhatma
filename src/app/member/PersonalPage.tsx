import { useState } from 'react';
import { shallowEqual } from 'react-redux';
import { FormControlLabel, Stack, Switch, Typography } from '@mui/material';
import { useWriteOperation } from '@/app/operations';
import {
  selectAssignmentByMemberId,
  selectKhatmas,
  selectRoster,
  useAppSelector,
  useAssignmentsSubscription,
  selectWirdCompletions,
  useWirdCompletionsSubscription,
} from '@/app/store';
import { SurfaceCard } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { memberReadingInsights } from '@/domain/progress';
import type { Assignment } from '@/domain/types';
import { isKhatma, isWird, memberBelongsToWird } from '@/domain/wird';
import { MemberHero } from './MemberHero';
import { MemberIdentitySummary } from './MemberIdentitySummary';
import { PendingAssignmentsCard } from './PendingAssignmentsCard';
import { PersonalCoverageCard } from './PersonalCoverageCard';
import { PersonalReadingInsights } from './PersonalReadingInsights';
import { useMemberIdentity } from './memberIdentityContext';

/** Selected-member identity plus Quran completion and reading-history insights. */
export function PersonalPage() {
  const [coverageOpen, setCoverageOpen] = useState(false);
  const { memberId, member } = useMemberIdentity();
  const roster = useAppSelector(selectRoster);
  const khatmas = useAppSelector(selectKhatmas);
  const assignments = useAppSelector(
    (state) =>
      khatmas
        .filter((khatma) => isKhatma(khatma) && khatma.memberIds.includes(memberId))
        .map((khatma) => selectAssignmentByMemberId(state, khatma.id, memberId))
        .filter((assignment): assignment is Assignment => assignment !== undefined),
    shallowEqual,
  );
  const wirdCompletions = useAppSelector(
    (state) =>
      khatmas
        .filter((series) => isWird(series) && memberBelongsToWird(series, memberId))
        .flatMap((series) => selectWirdCompletions(state, series.id)),
    shallowEqual,
  );
  const insights = memberReadingInsights({
    memberId,
    roster,
    khatmas,
    assignments,
    wirdCompletions,
  });

  return (
    <>
      <CompletedKhatmaAssignmentSubscriptions />
      <HistoricalWirdCompletionSubscriptions />
      <Stack spacing={4}>
        <MemberHero>
          <Typography component="h1" variant="subtitle1">
            {strings.personal.heading}
          </Typography>
        </MemberHero>
        <PendingAssignmentsCard />
        <PersonalReadingInsights insights={insights} />
        <PersonalCoverageCard
          open={coverageOpen}
          onOpenChange={setCoverageOpen}
          memberId={memberId}
          assignments={assignments}
          wirdCompletions={wirdCompletions}
          cyclePages={member?.completedPages ?? []}
          completedCycles={member?.coverageCycles}
        />
        <SurfaceCard icon="person" title={strings.personal.accountHeading}>
          <MemberIdentitySummary />
          <HoldPagesSwitch memberId={memberId} enabled={member?.holdPages === true} />
        </SurfaceCard>
      </Stack>
    </>
  );
}

function HoldPagesSwitch({ memberId, enabled }: { memberId: string; enabled: boolean }) {
  const updatePerson = useWriteOperation('updatePerson');

  return (
    <Stack spacing={1.5}>
      <FormControlLabel
        control={
          <Switch
            color="warning"
            checked={enabled}
            disabled={updatePerson.isPending}
            onChange={(_, checked) => {
              void updatePerson.execute(memberId, { holdPages: checked });
            }}
            slotProps={{ input: { 'aria-label': strings.personal.holdPages } }}
          />
        }
        label={
          <Typography component="span" sx={{ fontWeight: 800 }}>
            {strings.personal.holdPages}
          </Typography>
        }
        sx={{ m: 0, justifyContent: 'space-between', flexDirection: 'row-reverse' }}
      />
      {enabled ? (
        <Typography variant="caption" color="warning.dark" sx={{ fontWeight: 700 }}>
          {strings.personal.holdPagesHint}
        </Typography>
      ) : null}
      {updatePerson.state.status === 'failure' ? (
        <Typography role="alert" variant="caption" color="error.main">
          {strings.personal.holdPagesSaveError}
        </Typography>
      ) : null}
    </Stack>
  );
}

/** Retain historical assignment data only while the personal insights are visible. */
function CompletedKhatmaAssignmentSubscriptions() {
  const { memberId } = useMemberIdentity();
  const khatmaIds = useAppSelector(
    (state) =>
      selectKhatmas(state)
        .filter(
          (khatma) =>
            isKhatma(khatma) &&
            khatma.status === 'completed' &&
            khatma.memberIds.includes(memberId),
        )
        .map((khatma) => khatma.id),
    shallowEqual,
  );

  return khatmaIds.map((khatmaId) => (
    <CompletedKhatmaAssignmentSubscription key={khatmaId} khatmaId={khatmaId} />
  ));
}

function HistoricalWirdCompletionSubscriptions() {
  const { memberId } = useMemberIdentity();
  const ids = useAppSelector(
    (state) =>
      selectKhatmas(state)
        .filter((series) => isWird(series) && memberBelongsToWird(series, memberId))
        .map((series) => series.id),
    shallowEqual,
  );
  return ids.map((id) => <HistoricalWirdSubscription key={id} id={id} />);
}

function HistoricalWirdSubscription({ id }: { id: string }) {
  useWirdCompletionsSubscription(id);
  return null;
}

function CompletedKhatmaAssignmentSubscription({ khatmaId }: { khatmaId: string }) {
  useAssignmentsSubscription(khatmaId);
  return null;
}
