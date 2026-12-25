import { useState } from 'react';
import { shallowEqual } from 'react-redux';
import {
  Box,
  Avatar,
  ButtonBase,
  InputAdornment,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { AppIcon } from '@/components/icons';
import { personAvatar } from '@/domain/personAppearance';
import { alpha } from '@mui/material/styles';
import {
  selectAssignmentsForKhatma,
  selectAssignmentsListener,
  selectKhatmas,
  selectRoster,
  selectWirdCompletions,
  selectWirdCompletionsListener,
  useAppSelector,
  useAssignmentsSubscription,
} from '@/app/store';
import { DuplicatePersonNameError, useWriteOperation } from '@/app/operations';
import { useConfirmation } from '@/app/providers';
import {
  AppButton,
  AppTextField,
  NumberStepper,
  SurfaceCard,
  StatusChip,
} from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import { memberReliabilityScores, type MemberReliabilityScore } from '@/domain/progress';
import { isNameUnique, normalizeName } from '@/domain/validation';
import type { Person } from '@/domain/types';
import { isKhatma, isWird } from '@/domain/wird';

export function AdminRosterPage() {
  const roster = useAppSelector(selectRoster);
  const khatmas = useAppSelector(selectKhatmas);
  const assignments = useAppSelector(
    (state) =>
      khatmas
        .filter(isKhatma)
        .flatMap((khatma) => selectAssignmentsForKhatma(state, khatma.id)),
    shallowEqual,
  );
  const wirdCompletions = useAppSelector(
    (state) =>
      khatmas.filter(isWird).flatMap((wird) => selectWirdCompletions(state, wird.id)),
    shallowEqual,
  );
  const scoresReady = useAppSelector((state) =>
    khatmas.every((series) => {
      const listener = isWird(series)
        ? selectWirdCompletionsListener(state, series.id)
        : selectAssignmentsListener(state, series.id);
      return listener?.status === 'ready';
    }),
  );
  const reliabilityScores = scoresReady
    ? memberReliabilityScores(roster, assignments, wirdCompletions)
    : {};
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'paused'>('all');
  const [editing, setEditing] = useState<string>();
  const editingPerson = roster.find((person) => person.id === editing);
  const query = search.trim();
  const results = roster.filter((person) => person.name.includes(query));
  const active = results.filter((person) => person.enabled).length;
  const matches = results.filter(
    (person) => filter === 'all' || person.enabled === (filter === 'active'),
  );

  return (
    <Stack component="section" spacing={3} data-react-surface="admin" data-route="roster">
      <CompletedKhatmaAssignmentSubscriptions />
      <AddPersonForm roster={roster} />
      <SurfaceCard appear={0}>
        <AppTextField
          type="search"
          placeholder={strings.admin.searchPlaceholder}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          slotProps={{
            htmlInput: { 'aria-label': strings.admin.searchPlaceholder },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <AppIcon name="search" size={20} />
                </InputAdornment>
              ),
            },
          }}
        />
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
          {(
            [
              ['all', strings.admin.filterAll, results.length],
              ['active', strings.admin.filterActive, active],
              ['paused', strings.admin.filterPaused, results.length - active],
            ] as const
          ).map(([value, label, count]) => (
            <StatusChip
              key={value}
              aria-pressed={filter === value}
              tone={filter === value ? 'primary' : 'neutral'}
              label={label + ' ' + toWesternDigits(count)}
              onClick={() => setFilter(value)}
              sx={{
                height: 44,
                border: 1,
                borderColor: filter === value ? 'primary.main' : 'transparent',
                fontVariantNumeric: 'tabular-nums',
                '& .MuiChip-label': { px: 1.5 },
              }}
            />
          ))}
        </Stack>
        {roster.length === 0 ? (
          <Typography color="text.secondary">{strings.admin.emptyRoster}</Typography>
        ) : matches.length === 0 ? (
          <Typography color="text.secondary">{strings.admin.noMatches}</Typography>
        ) : (
          <Stack component="ul" spacing={0} sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {matches.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                onRename={() => setEditing(person.id)}
                reliability={reliabilityScores[person.id]}
              />
            ))}
          </Stack>
        )}
      </SurfaceCard>
      {editingPerson && (
        <RenamePersonDialog
          key={editingPerson.id}
          open
          person={editingPerson}
          roster={roster}
          onClose={() => setEditing(undefined)}
        />
      )}
    </Stack>
  );
}

/** Retain completed assignment histories only while roster grades are visible. */
function CompletedKhatmaAssignmentSubscriptions() {
  const completedIds = useAppSelector(
    (state) =>
      selectKhatmas(state)
        .filter((khatma) => isKhatma(khatma) && khatma.status === 'completed')
        .map((khatma) => khatma.id),
    shallowEqual,
  );
  return completedIds.map((khatmaId) => (
    <CompletedKhatmaAssignmentSubscription key={khatmaId} khatmaId={khatmaId} />
  ));
}

function CompletedKhatmaAssignmentSubscription({ khatmaId }: { khatmaId: string }) {
  useAssignmentsSubscription(khatmaId);
  return null;
}

function PersonRow({
  person,
  onRename,
  reliability,
}: {
  person: Person;
  onRename: () => void;
  reliability?: MemberReliabilityScore;
}) {
  const updatePerson = useWriteOperation('updatePerson');
  const removePerson = useWriteOperation('removePerson');
  const { confirm } = useConfirmation();
  const [expanded, setExpanded] = useState(false);
  const reliabilityTone =
    reliability === undefined
      ? 'loading'
      : reliability.grade >= 8
        ? 'top'
        : reliability.grade >= 5
          ? 'medium'
          : 'bad';

  const onRemove = async () => {
    const confirmed = await confirm({
      message: strings.admin.confirmRemove,
      tone: 'danger',
    });
    if (confirmed) void removePerson.execute(person.id);
  };

  return (
    <Box component="li" sx={{ borderBlockStart: '1px solid', borderColor: 'divider' }}>
      <ButtonBase
        aria-label={strings.admin.manageMember + ': ' + person.name}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        sx={(theme) => ({
          display: 'flex',
          width: '100%',
          gap: 2,
          py: 3,
          textAlign: 'start',
          borderRadius: theme.custom.radii.cardSm + 'px',
          '&:hover': { bgcolor: theme.custom.surfaceSunken },
        })}
      >
        <Avatar
          sx={(theme) => ({
            bgcolor: person.enabled
              ? theme.custom.emeraldSoft
              : theme.custom.surfaceSunken,
            color: person.enabled ? 'primary.main' : 'text.secondary',
            fontSize: '1rem',
          })}
        >
          {personAvatar(person)}
        </Avatar>
        <Stack
          component="span"
          sx={{ flex: 1, minWidth: 0, gap: 1, alignItems: 'start' }}
        >
          <Typography component="span" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
            {person.name}
          </Typography>
          <Stack
            component="span"
            direction="row"
            sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}
          >
            <StatusChip
              component="span"
              size="small"
              tone={person.enabled ? 'primary' : 'neutral'}
              label={
                person.enabled ? strings.admin.activeBadge : strings.admin.disabledBadge
              }
            />
            <Box
              component="span"
              dir="ltr"
              data-grade-tone={reliabilityTone}
              aria-label={`${strings.admin.reliabilityScore}: ${reliability ? toWesternDigits(reliability.grade) : '—'} / 10`}
              title={
                reliability
                  ? strings.admin.reliabilityScoreDetails
                      .replace(
                        '{streak}',
                        toWesternDigits(reliability.longestRoundStreak),
                      )
                      .replace(
                        '{pages}',
                        toWesternDigits(reliability.averageCompletedPagesPerReadingDay),
                      )
                  : strings.common.loading
              }
              sx={(theme) => ({
                flex: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.4,
                px: 1.25,
                py: 0.4,
                borderRadius: theme.custom.radii.round + 'px',
                color:
                  reliabilityTone === 'top'
                    ? theme.custom.goldInk
                    : reliabilityTone === 'medium'
                      ? theme.palette.mode === 'dark'
                        ? theme.palette.warning.light
                        : theme.palette.warning.dark
                      : reliabilityTone === 'bad'
                        ? theme.palette.error.main
                        : theme.palette.text.secondary,
                backgroundColor:
                  reliabilityTone === 'top'
                    ? theme.custom.goldSoft
                    : reliabilityTone === 'medium'
                      ? alpha(theme.palette.warning.main, 0.16)
                      : reliabilityTone === 'bad'
                        ? alpha(theme.palette.error.main, 0.13)
                        : theme.palette.action.hover,
                fontSize: '0.75rem',
                fontWeight: 800,
                fontVariantNumeric: 'tabular-nums',
              })}
            >
              {reliabilityTone === 'top' ? (
                <AppIcon name="star" size={15} tone="gold" />
              ) : null}
              {reliability ? toWesternDigits(reliability.grade) : '—'} / 10
            </Box>
          </Stack>
        </Stack>
        <AppIcon
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={20}
          sx={{ color: 'text.secondary' }}
        />
      </ButtonBase>
      {expanded && (
        <Stack
          spacing={2}
          sx={(theme) => ({
            p: 2,
            mb: 3,
            bgcolor: theme.custom.surfaceSunken,
            borderRadius: theme.custom.radii.cardSm + 'px',
            '& .MuiIconButton-root': { width: 44, height: 44 },
          })}
        >
          <Stack
            direction="row"
            sx={{
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {strings.admin.pagesPerDayLabel}
            </Typography>
            <NumberStepper
              label={strings.admin.pagesPerDayLabel}
              value={person.pagesPerDay}
              min={1}
              disabled={updatePerson.isPending}
              onChange={(value) =>
                void updatePerson.execute(person.id, { pagesPerDay: value })
              }
            />
          </Stack>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <AppButton
              variant="outlined"
              disabled={updatePerson.isPending}
              sx={{ flex: 1, minHeight: 44, px: 1 }}
              onClick={() =>
                void updatePerson.execute(person.id, { enabled: !person.enabled })
              }
            >
              {person.enabled ? strings.admin.disable : strings.admin.enable}
            </AppButton>
            <IconButton
              color="primary"
              title={strings.admin.rename}
              aria-label={strings.admin.rename + ': ' + person.name}
              onClick={onRename}
            >
              <AppIcon name="edit" />
            </IconButton>
            <IconButton
              color="error"
              title={strings.admin.remove}
              aria-label={strings.admin.remove + ': ' + person.name}
              disabled={removePerson.isPending}
              onClick={() => void onRemove()}
            >
              <AppIcon name="delete" />
            </IconButton>
          </Stack>
        </Stack>
      )}
    </Box>
  );
}

function RenamePersonDialog({
  open,
  person,
  roster,
  onClose,
}: {
  open: boolean;
  person: Person;
  roster: readonly Person[];
  onClose: () => void;
}) {
  const renamePerson = useWriteOperation('renamePerson');
  const [name, setName] = useState(person.name);
  const [error, setError] = useState('');

  const close = () => {
    if (renamePerson.isPending) return;
    setName(person.name);
    setError('');
    onClose();
  };

  const onConfirm = async () => {
    const normalized = normalizeName(name);
    if (!normalized) {
      setError(strings.admin.nameRequired);
      return;
    }
    const otherMembers = roster.filter((candidate) => candidate.id !== person.id);
    if (!isNameUnique(normalized, otherMembers)) {
      setError(strings.admin.nameTaken);
      return;
    }
    if (normalized === person.name) {
      close();
      return;
    }

    setError('');
    const result = await renamePerson.execute(person.id, normalized);
    if (result.status === 'success') {
      setName(normalized);
      onClose();
      return;
    }
    setError(
      result.error instanceof DuplicatePersonNameError
        ? strings.admin.nameTaken
        : strings.admin.saveError,
    );
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="xs"
      aria-labelledby={`rename-person-${person.id}`}
    >
      <DialogTitle id={`rename-person-${person.id}`}>
        {strings.admin.renameHeading}
      </DialogTitle>
      <DialogContent>
        <AppTextField
          autoFocus
          label={strings.admin.namePlaceholder}
          value={name}
          error={Boolean(error)}
          helperText={error || undefined}
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError('');
          }}
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions>
        <AppButton
          variant="text"
          color="inherit"
          disabled={renamePerson.isPending}
          onClick={close}
        >
          {strings.common.cancel}
        </AppButton>
        <AppButton disabled={renamePerson.isPending} onClick={() => void onConfirm()}>
          {strings.common.confirm}
        </AppButton>
      </DialogActions>
    </Dialog>
  );
}

function AddPersonForm({ roster }: { roster: readonly Person[] }) {
  const addPerson = useWriteOperation('addPerson');
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [emoji, setEmoji] = useState('');
  const [pagesPerDay, setPagesPerDay] = useState('2');
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const onAdd = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError(strings.admin.nameRequired);
      return;
    }
    if (!isNameUnique(trimmedName, roster)) {
      setError(strings.admin.nameTaken);
      return;
    }
    const parsed = parseInt(pagesPerDay, 10);
    const resolvedPages = Math.max(1, Number.isInteger(parsed) ? parsed : 2);
    const result = await addPerson.execute({
      name: trimmedName,
      note: note.trim() || undefined,
      ...(emoji.trim() ? { emoji: emoji.trim() } : {}),
      pagesPerDay: resolvedPages,
    });
    if (result.status !== 'success') {
      setError(
        result.error instanceof DuplicatePersonNameError
          ? strings.admin.nameTaken
          : strings.admin.saveError,
      );
      return;
    }
    setOpen(false);
    setName('');
    setNote('');
    setEmoji('');
    setError('');
  };

  return (
    <Box>
      {!open ? (
        <AppButton fullWidth onClick={() => setOpen(true)} sx={{ gap: 2, minHeight: 48 }}>
          <AppIcon name="add" />
          {strings.admin.addPerson}
        </AppButton>
      ) : (
        <SurfaceCard title={strings.admin.addPerson} appear={0}>
          <Stack spacing={3}>
            <AppTextField
              label={strings.admin.namePlaceholder}
              value={name}
              error={Boolean(error)}
              onChange={(event) => setName(event.target.value)}
            />
            <AppTextField
              label={strings.admin.notePlaceholder}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
            <AppTextField
              label={strings.settings.avatarLabel}
              helperText={strings.settings.avatarHelper}
              value={emoji}
              fieldWidth={180}
              onChange={(event) => setEmoji(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 16 } }}
            />
            <Stack
              direction="row"
              spacing={2}
              useFlexGap
              sx={{ alignItems: 'center', flexWrap: 'wrap' }}
            >
              <AppTextField
                type="number"
                label={strings.admin.pagesPerDayLabel}
                value={pagesPerDay}
                fieldWidth={120}
                onChange={(event) => setPagesPerDay(event.target.value)}
                slotProps={{ htmlInput: { min: 1, inputMode: 'numeric' } }}
              />
            </Stack>
            <Stack direction="row" spacing={2}>
              <AppButton
                variant="text"
                disabled={addPerson.isPending}
                onClick={() => setOpen(false)}
              >
                {strings.common.cancel}
              </AppButton>
              <AppButton disabled={addPerson.isPending} onClick={() => void onAdd()}>
                {strings.admin.addPerson}
              </AppButton>
            </Stack>
            {error ? (
              <Typography role="alert" color="error.main">
                {error}
              </Typography>
            ) : null}
          </Stack>
        </SurfaceCard>
      )}
    </Box>
  );
}
