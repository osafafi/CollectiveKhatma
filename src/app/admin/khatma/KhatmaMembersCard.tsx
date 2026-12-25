import { AppIcon } from '@/components/icons';
import {
  Box,
  FormControlLabel,
  Avatar,
  ButtonBase,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import { useWriteOperation } from '@/app/operations';
import { useConfirmation } from '@/app/providers';
import { AppButton, StatusChip, SurfaceCard } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import type { Surah } from '@/content/quran/types';
import { warningLevel } from '@/domain/distribution';
import { isChunkReleased, isRoundDone, latestReadableChunk } from '@/domain/progress';
import { activeKhatmaIdsInSeries } from '@/domain/series';
import type { Assignment, Khatma, Person } from '@/domain/types';
import { AddKhatmaMemberForm } from './AddKhatmaMemberForm';
import { KhatmaCapacityEditor } from './KhatmaCapacityEditor';
import { useState } from 'react';
import { personAvatar } from '@/domain/personAppearance';
import { formatPageRanges, toWesternDigits } from '@/content/quran/symbols';

interface KhatmaMembersCardProps {
  khatma: Khatma;
  khatmas: readonly Khatma[];
  assignments: readonly Assignment[];
  roster: readonly Person[];
  surahs: readonly Surah[] | null;
}

/** Member progress and member-management actions for an active khatma. */
export function KhatmaMembersCard({
  khatma,
  khatmas,
  assignments,
  roster,
  surahs,
}: KhatmaMembersCardProps) {
  const rows = khatma.memberIds
    .flatMap((memberId) => {
      const person = roster.find((candidate) => candidate.id === memberId);
      if (!person) return [];
      return [
        {
          person,
          assignment: assignments.find(
            (assignment) => assignment.memberId === memberId,
          ) ?? {
            memberId,
            rounds: [],
            doneByRound: {},
            missedStreak: 0,
          },
        },
      ];
    })
    .sort(
      (left, right) =>
        Number(left.person.enabled === false) - Number(right.person.enabled === false),
    );
  return (
    <SurfaceCard title={strings.admin.membersProgress}>
      <Stack spacing={0}>
        {rows.length > 0 ? (
          rows.map(({ person, assignment }) => (
            <KhatmaMemberRow
              key={assignment.memberId}
              khatma={khatma}
              khatmas={khatmas}
              assignment={assignment}
              person={person}
              surahs={surahs}
            />
          ))
        ) : (
          <Typography color="text.secondary" sx={{ py: 2 }}>
            {strings.common.loading}
          </Typography>
        )}
        <AddKhatmaMemberForm khatma={khatma} roster={roster} surahs={surahs} />
      </Stack>
    </SurfaceCard>
  );
}

interface KhatmaMemberRowProps {
  khatma: Khatma;
  khatmas: readonly Khatma[];
  assignment: Assignment;
  person: Person;
  surahs: readonly Surah[] | null;
}

function KhatmaMemberRow({
  khatma,
  khatmas,
  assignment,
  person,
  surahs,
}: KhatmaMemberRowProps) {
  // Mount on first use, then retain unsaved capacity edits across collapse.
  const [expanded, setExpanded] = useState<boolean>();
  const level = warningLevel(assignment.missedStreak);
  const chunk = latestReadableChunk(assignment);
  const done = chunk ? isRoundDone(assignment, chunk.round) : false;
  const pending = chunk !== undefined && !done;

  const clearWarning = useWriteOperation('clearWarning');
  const markRoundDone = useWriteOperation('markRoundDone');
  const clearRoundDone = useWriteOperation('clearRoundDone');
  const releaseMemberChunk = useWriteOperation('releaseMemberChunk');
  const removeMemberFromKhatma = useWriteOperation('removeMemberFromKhatma');
  const updatePerson = useWriteOperation('updatePerson');
  const { confirm } = useConfirmation();

  const onClearWarning = () => {
    const activeIds = activeKhatmaIdsInSeries(khatmas, khatma.seriesId);
    void clearWarning.execute(activeIds, assignment.memberId);
  };

  const onToggleChunk = () => {
    if (!chunk) return;
    if (done) void clearRoundDone.execute(khatma.id, assignment.memberId, chunk.round);
    else {
      void markRoundDone.execute(
        khatma.id,
        assignment.memberId,
        chunk.round,
        activeKhatmaIdsInSeries(khatmas, khatma.seriesId),
      );
    }
  };

  const onReturnToPool = async () => {
    const confirmed = await confirm(strings.admin.confirmReturnToPool);
    if (confirmed) void releaseMemberChunk.execute(khatma.id, assignment.memberId);
  };

  const onRemove = async () => {
    const confirmed = await confirm({
      message: strings.admin.confirmRemoveFromKhatma,
      tone: 'danger',
    });
    if (confirmed) void removeMemberFromKhatma.execute(khatma.id, assignment.memberId);
  };

  return (
    <Box sx={{ borderBlockEnd: '1px solid', borderColor: 'divider' }}>
      <ButtonBase
        aria-expanded={!!expanded}
        onClick={() => setExpanded(!expanded)}
        sx={{
          width: '100%',
          '@media (max-width:359px)': {
            gap: 1,
            '& .MuiAvatar-root': { width: 28, height: 28 },
            '& .MuiChip-label': { px: 1.5 },
            '& .MuiChip-root': { maxWidth: 'none' },
          },
          textAlign: 'start',
          gap: 2,
          py: 3,
          overflowWrap: 'anywhere',
        }}
      >
        <Avatar
          sx={(theme) => ({
            width: 36,
            height: 36,
            bgcolor: theme.custom.emeraldSoft,
            color: 'primary.main',
            fontSize: '1rem',
          })}
        >
          {personAvatar(person)}
        </Avatar>
        <Stack component="span" sx={{ flex: 1, minWidth: 0, gap: 1 }}>
          <Stack
            component="span"
            direction="row"
            sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}
          >
            <Typography
              component="span"
              sx={{
                fontWeight: 800,
                ...(!person.enabled
                  ? { color: 'text.secondary', textDecoration: 'line-through' }
                  : {}),
              }}
            >
              {person.name}
            </Typography>
            {level !== 'none' && (
              <StatusChip
                size="small"
                tone={level === 'red' ? 'danger' : 'warning'}
                icon={<AppIcon name="warning" size={16} />}
                label={
                  level === 'red'
                    ? strings.admin.warningRedWord
                    : strings.admin.warningYellowWord
                }
              />
            )}
          </Stack>
          <Typography
            component="span"
            variant="body2"
            color="text.secondary"
            sx={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {chunk ? (
              <>
                {strings.admin.roundWord} {toWesternDigits(chunk.round)} ·{' '}
                <Box
                  component="span"
                  sx={{
                    fontWeight: 800,
                    color: 'primary.main',
                    display: 'inline-block',
                    maxWidth: '100%',
                  }}
                >
                  {formatPageRanges(chunk.pages)}
                </Box>
              </>
            ) : assignment.rounds.some(isChunkReleased) ? (
              strings.admin.chunkReleased
            ) : (
              strings.admin.noChunk
            )}
          </Typography>
        </Stack>
        {chunk && (
          <StatusChip
            size="small"
            tone={done ? 'success' : 'neutral'}
            icon={<AppIcon name={done ? 'check' : 'clock'} size={16} />}
            label={done ? strings.admin.chunkDone : strings.admin.chunkPending}
          />
        )}
        <AppIcon name={expanded ? 'chevron-up' : 'chevron-down'} size={18} />
      </ButtonBase>
      {expanded !== undefined && (
        <Stack spacing={3} sx={{ display: expanded ? 'flex' : 'none', pb: 3 }}>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
            {chunk && (
              <AppButton variant="outlined" onClick={onToggleChunk}>
                {done ? strings.admin.undo : strings.admin.markDone}
              </AppButton>
            )}
            {level !== 'none' && (
              <AppButton variant="text" onClick={onClearWarning}>
                {strings.admin.clearWarning}
              </AppButton>
            )}
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  color="warning"
                  checked={person.holdPages === true}
                  disabled={updatePerson.isPending}
                  onChange={(_, checked) => {
                    void updatePerson.execute(person.id, { holdPages: checked });
                  }}
                  slotProps={{
                    input: {
                      'aria-label': `${strings.personal.holdPages}: ${person.name}`,
                    },
                  }}
                />
              }
              label={strings.personal.holdPages}
              sx={{ m: 0, minHeight: 44 }}
            />
            {person.enabled === false ? (
              <AppButton
                variant="outlined"
                disabled={updatePerson.isPending}
                onClick={() => void updatePerson.execute(person.id, { enabled: true })}
              >
                {strings.admin.enable}
              </AppButton>
            ) : null}
            {pending ? (
              <AppButton
                variant="text"
                quiet
                color="inherit"
                onClick={() => void onReturnToPool()}
              >
                {strings.admin.returnToPool}
              </AppButton>
            ) : null}
          </Box>
          {person.enabled ? (
            <KhatmaCapacityEditor khatma={khatma} person={person} surahs={surahs} />
          ) : null}
          <AppButton
            variant="text"
            color="error"
            startIcon={<AppIcon name="user-remove" size={18} />}
            aria-label={strings.admin.removeFromKhatma + ': ' + person.name}
            onClick={() => void onRemove()}
          >
            {strings.admin.removeFromKhatma}
          </AppButton>
        </Stack>
      )}
    </Box>
  );
}
