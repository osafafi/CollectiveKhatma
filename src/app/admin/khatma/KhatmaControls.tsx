import { activeFirst } from '@/domain/memberOrder';
import { MemberName } from '../MemberName';
import { Stack, Typography } from '@mui/material';
import { useWriteOperation } from '@/app/operations';
import { useRememberedRemainderAssigneeId } from '@/app/persistence';
import { useConfirmation } from '@/app/providers';
import { useAdminNavigate } from '@/app/routing/hooks';
import { useCreateKhatmaPrefill } from '@/app/admin/createKhatmaPrefillContext';
import {
  AppButton,
  AppSelectField,
  SurfaceCard,
  type SelectOption,
} from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import type { Khatma, Person } from '@/domain/types';
import { todayIso } from '@/app/admin/todayIso';

const DEFAULT_REMAINDER_ASSIGNEE_ID = 'ELHROjNnSMgIWMnZKLYH';

/** Reciter, lifecycle, and destructive controls for an active khatma. */
export function ActiveKhatmaControls({
  khatma,
  roster,
}: {
  khatma: Khatma;
  roster: readonly Person[];
}) {
  const members = roster.filter((person) => khatma.memberIds.includes(person.id));
  const updateKhatma = useWriteOperation('updateKhatma');
  const completeKhatma = useWriteOperation('completeKhatma');
  const assignRemainingPages = useWriteOperation('assignRemainingPages');
  const deleteKhatma = useWriteOperation('deleteKhatma');
  const { confirm } = useConfirmation();
  const [rememberedAssigneeId, rememberAssigneeId] = useRememberedRemainderAssigneeId(
    DEFAULT_REMAINDER_ASSIGNEE_ID,
  );
  const remainderAssigneeId = members.some((person) => person.id === rememberedAssigneeId)
    ? rememberedAssigneeId!
    : members.some((person) => person.id === DEFAULT_REMAINDER_ASSIGNEE_ID)
      ? DEFAULT_REMAINDER_ASSIGNEE_ID
      : '';

  const onComplete = async () => {
    const confirmed = await confirm(strings.admin.confirmComplete);
    if (confirmed) void completeKhatma.execute(khatma.id);
  };
  const onDelete = async () => {
    const confirmed = await confirm({
      message: strings.admin.confirmRemoveKhatma,
      tone: 'danger',
    });
    if (confirmed) void deleteKhatma.execute(khatma.id);
  };

  const onAssignRemaining = async () => {
    const assignee = members.find((person) => person.id === remainderAssigneeId);
    if (!assignee || khatma.remainingPages.length === 0) return;
    const confirmed = await confirm(
      strings.admin.confirmAssignRemaining
        .replace('{count}', toWesternDigits(khatma.remainingPages.length))
        .replace('{member}', assignee.name),
    );
    if (confirmed) {
      void assignRemainingPages.execute(khatma.id, assignee.id, todayIso());
    }
  };

  const reciterOptions: SelectOption[] = members.sort(activeFirst).map((person) => ({
    value: person.id,
    label: <MemberName person={person} />,
  }));

  return (
    <SurfaceCard>
      <Stack spacing={3}>
        {members.length > 0 ? (
          <AppSelectField
            label={strings.admin.reciterIs}
            value={khatma.duaReciterId ?? ''}
            options={reciterOptions}
            fieldWidth={240}
            onChange={(value) =>
              void updateKhatma.execute(khatma.id, { duaReciterId: value })
            }
          />
        ) : null}
        {khatma.remainingPages.length > 0 && members.length > 0 ? (
          <Stack spacing={1.5}>
            <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 800 }}>
              {strings.admin.assignRemainingHeading}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {strings.admin.assignRemainingDescription.replace(
                '{count}',
                toWesternDigits(khatma.remainingPages.length),
              )}
            </Typography>
            <Stack
              direction="row"
              spacing={2}
              useFlexGap
              sx={{ alignItems: 'center', flexWrap: 'wrap' }}
            >
              <AppSelectField
                label={strings.admin.remainingAssigneeLabel}
                value={remainderAssigneeId}
                options={reciterOptions}
                fieldWidth={240}
                disabled={assignRemainingPages.isPending}
                onChange={(value) => rememberAssigneeId(value)}
              />
              <AppButton
                variant="outlined"
                disabled={!remainderAssigneeId || assignRemainingPages.isPending}
                onClick={() => void onAssignRemaining()}
              >
                {strings.admin.assignRemainingButton}
              </AppButton>
            </Stack>
            {assignRemainingPages.state.status === 'failure' ? (
              <Typography role="alert" variant="caption" color="error.main">
                {strings.admin.assignRemainingError}
              </Typography>
            ) : null}
          </Stack>
        ) : null}
        <Stack direction="row" spacing={2} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <StartNextKhatmaButton khatma={khatma} />
          <AppButton gold onClick={() => void onComplete()}>
            {strings.admin.markComplete}
          </AppButton>
          <AppButton variant="text" quiet color="error" onClick={() => void onDelete()}>
            {strings.admin.remove}
          </AppButton>
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}

/** Completed khatmas expose only the start-next action. */
export function CompletedKhatmaControls({ khatma }: { khatma: Khatma }) {
  return (
    <SurfaceCard>
      <StartNextKhatmaButton khatma={khatma} />
    </SurfaceCard>
  );
}

/** Prefill the create form for the next khatma in this series and navigate to it. */
function StartNextKhatmaButton({ khatma }: { khatma: Khatma }) {
  const { requestPrefill } = useCreateKhatmaPrefill();
  const navigate = useAdminNavigate();

  const onStartNext = () => {
    requestPrefill({
      seriesName: khatma.seriesName,
      scope: khatma.scope,
      memberIds: [...khatma.memberIds],
      memberCaps: Object.fromEntries(
        Object.entries(khatma.capacities).map(([memberId, capacity]) => [
          memberId,
          { ...capacity },
        ]),
      ),
      reciterId: khatma.duaReciterId,
    });
    navigate({ name: 'khatmas' });
  };

  return (
    <AppButton variant="outlined" onClick={onStartNext}>
      {strings.admin.startNext}
    </AppButton>
  );
}
