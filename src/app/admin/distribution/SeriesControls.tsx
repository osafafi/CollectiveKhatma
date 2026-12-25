import { shallowEqual } from 'react-redux';
import {
  selectRoster,
  selectAssignmentsForKhatma,
  selectAssignmentsListener,
  useAppSelector,
  useAssignmentsSubscription,
} from '@/app/store';
import type { SeriesGroup } from '@/domain/series';
import type { Khatma } from '@/domain/types';
import type { QuranScopeMaps } from '../useQuranScopeMaps';
import { DistributionPlannerDialog } from './DistributionPlannerDialog';

export function SeriesControls({
  group,
  retainHistory = false,
  allKhatmas,
  scopeMaps,
}: {
  group: SeriesGroup;
  retainHistory?: boolean;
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

  return (
    <>
      {retainHistory &&
        needsHistory &&
        allKhatmas
          .filter((k) => k.status === 'completed')
          .map((k) => <HistorySubscription key={k.id} khatmaId={k.id} />)}
      <DistributionPlannerDialog
        launcher="compact"
        group={group}
        allKhatmas={allKhatmas}
        roster={roster}
        assignmentsByKhatma={assignmentsByKhatma}
        assignmentsReady={assignmentsReady}
        historyReady={historyReady}
        scopeMaps={scopeMaps}
      />
    </>
  );
}
export function HistorySubscription({ khatmaId }: { khatmaId: string }) {
  useAssignmentsSubscription(khatmaId);
  return null;
}
