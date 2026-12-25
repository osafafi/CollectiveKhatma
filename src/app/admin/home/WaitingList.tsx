import { useState } from 'react';
import { Avatar, Box, IconButton, Snackbar, Stack, Typography } from '@mui/material';
import { AppIcon } from '@/components/icons';
import { SurfaceCard, AppButton } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { formatPageRanges, toWesternDigits } from '@/content/quran/symbols';
import { personAvatar } from '@/domain/personAppearance';
import type { Person } from '@/domain/types';
import type { RoundReaderRecord } from '@/domain/progress';
import { buildReminder, type ReminderGroup } from './reminder';

const labels = strings.admin;
type People = ReadonlyMap<string, Person>;

export function ReaderList({
  records,
  people,
}: {
  records: readonly RoundReaderRecord[];
  people: People;
}) {
  return (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {records.map((record) => {
        const person = people.get(record.memberId);
        const name = person?.name ?? record.memberId;
        const avatar = person ? personAvatar(person) : '?';
        return (
          <Stack
            key={record.memberId}
            component="li"
            direction="row"
            sx={{
              alignItems: 'center',
              gap: 2,
              py: 2,
              '& + li': { borderBlockStart: '1px solid', borderColor: 'divider' },
            }}
          >
            <Avatar
              role="img"
              aria-label={name + ': ' + avatar}
              sx={(theme) => ({
                width: 36,
                height: 36,
                bgcolor: theme.custom.emeraldSoft,
                color: 'primary.main',
                fontSize: '1rem',
              })}
            >
              {avatar}
            </Avatar>
            <Stack
              direction="row"
              sx={{
                flex: 1,
                minWidth: 0,
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                columnGap: 2,
                overflowWrap: 'anywhere',
              }}
            >
              <Typography component="span" sx={{ fontWeight: 700 }}>
                {name}
              </Typography>
              <Typography component="span" variant="body2" color="text.secondary">
                {labels.roundWord} {toWesternDigits(record.round)} ·{' '}
                <Box
                  component="bdi"
                  dir="ltr"
                  sx={{ fontWeight: 800, color: 'primary.main', fontSize: '1rem' }}
                >
                  {formatPageRanges(record.pages)}
                </Box>
              </Typography>
            </Stack>
          </Stack>
        );
      })}
    </Box>
  );
}

export function WaitingList({
  groups,
  people,
  ready,
  hasCompleted,
}: {
  groups: readonly (ReminderGroup & { id: string })[];
  people: People;
  ready: boolean;
  hasCompleted: boolean;
}) {
  const [notice, setNotice] = useState('');
  async function share(selected: readonly ReminderGroup[]) {
    setNotice('');
    const text = buildReminder(selected, people);
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if (
          error &&
          typeof error === 'object' &&
          'name' in error &&
          error.name === 'AbortError'
        )
          return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setNotice(labels.reminderCopied);
    } catch {
      setNotice(labels.reminderFailed);
    }
  }
  if (!groups.length)
    return (
      <SurfaceCard appear={1} tone={ready && hasCompleted ? 'gold' : 'default'}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 2 }}>
          {ready && hasCompleted && (
            <AppIcon
              name="sparkle"
              tone="gold"
              sx={(theme) => ({ color: theme.custom.goldInk })}
            />
          )}
          <Typography sx={{ fontWeight: 700 }}>
            {!ready
              ? strings.common.loading
              : hasCompleted
                ? labels.allRead
                : labels.noPending}
          </Typography>
        </Stack>
      </SurfaceCard>
    );
  return (
    <SurfaceCard appear={1}>
      <Stack
        direction="row"
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography variant="h3" component="h2">
          {labels.waitingTitle}
        </Typography>
        <AppButton
          disabled={!ready}
          onClick={() => void share(groups)}
          sx={{ px: 2, minHeight: 44, gap: 1 }}
        >
          <AppIcon name="share" size={18} />
          {labels.shareAll}
        </AppButton>
      </Stack>
      {groups.map((group) => (
        <Box key={group.id} id={'waiting-' + group.id} tabIndex={-1}>
          <Stack
            direction="row"
            sx={(theme) => ({
              alignItems: 'center',
              gap: 2,
              paddingInlineStart: 2,
              bgcolor: theme.custom.emeraldSoft,
              borderRadius: theme.custom.radii.cardSm + 'px',
              color: 'primary.main',
            })}
          >
            <Typography
              component="h3"
              sx={{ flex: 1, fontWeight: 800, overflowWrap: 'anywhere' }}
            >
              {group.title}
            </Typography>
            <IconButton
              color="primary"
              disabled={!ready}
              aria-label={labels.shareGroup + ': ' + group.title}
              onClick={() => void share([group])}
              sx={{ width: 44, height: 44 }}
            >
              <AppIcon name="share" size={20} />
            </IconButton>
          </Stack>
          <ReaderList records={group.pending} people={people} />
        </Box>
      ))}
      <Snackbar
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
        open={!!notice}
        message={notice}
        autoHideDuration={4000}
        onClose={() => setNotice('')}
      />
    </SurfaceCard>
  );
}
