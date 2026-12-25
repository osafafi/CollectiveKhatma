import { useState } from 'react';
import { Link, Stack, Typography } from '@mui/material';
import {
  selectAssignmentsListener,
  selectAssignmentsForKhatma,
  useAppSelector,
} from '@/app/store';
import { AdminRouteLink } from '@/app/routing/RouteLink';
import {
  ProgressBar,
  CollapsibleCard,
  KhatmaSeriesArtwork,
  StatusChip,
} from '@/components/primitives';
import { toWesternDigits } from '@/content/quran/symbols';
import { strings } from '@/content/strings.ar';
import { khatmaProgress, roundReaderRecords } from '@/domain/progress';
import { khatmasListEntries, seriesTitle } from '@/domain/series';
import type { Khatma } from '@/domain/types';
import { isKhatma, isWird } from '@/domain/wird';

/** Active entries and terminal histories, grouped by reading type. */
export function KhatmasList({ khatmas }: { khatmas: readonly Khatma[] }) {
  const ordered = khatmasListEntries(khatmas).sort((a, b) => {
    if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
    return b.createdAt - a.createdAt;
  });
  return (
    <Stack spacing={3}>
      <SeriesSection entries={ordered.filter(isKhatma)} kind="khatma" />
      <SeriesSection entries={ordered.filter(isWird)} kind="wird" />
    </Stack>
  );
}

function SeriesSection({
  entries,
  kind,
}: {
  entries: Khatma[];
  kind: 'khatma' | 'wird';
}) {
  const [open, setOpen] = useState(true);
  const wird = kind === 'wird';
  return (
    <CollapsibleCard
      icon={wird ? 'wird' : 'khatmas'}
      iconTone={wird ? 'wird' : 'primary'}
      title={wird ? strings.admin.wirdsListHeading : strings.admin.khatmasListHeading}
      headingComponent="h2"
      open={open}
      onOpenChange={setOpen}
      summaryEnd={
        <StatusChip
          size="small"
          tone={wird ? 'wird' : 'primary'}
          label={toWesternDigits(entries.length)}
        />
      }
      sx={
        wird
          ? (theme) => ({
              borderColor: theme.custom.wird,
              backgroundImage: theme.custom.wirdCardBg,
              '& summary h2': { color: theme.custom.wirdInk },
            })
          : undefined
      }
    >
      {entries.length > 0 ? (
        <Stack sx={{ '& > :first-of-type': { borderBlockStart: 0 } }}>
          {entries.map((khatma) => (
            <KhatmaListLine key={khatma.id} khatma={khatma} />
          ))}
        </Stack>
      ) : (
        <Typography color="text.secondary">
          {wird ? strings.admin.emptyWirdsList : strings.admin.emptyKhatmasList}
        </Typography>
      )}
    </CollapsibleCard>
  );
}

function KhatmaListLine({ khatma }: { khatma: Khatma }) {
  const assignments = useAppSelector((state) =>
    selectAssignmentsForKhatma(state, khatma.id),
  );
  const wird = isWird(khatma);
  const ready = useAppSelector(
    (state) => selectAssignmentsListener(state, khatma.id)?.status === 'ready',
  );
  const active = khatma.status === 'active';
  const title = seriesTitle(khatma, toWesternDigits);
  const percent = wird
    ? 0
    : khatma.status === 'completed'
      ? 100
      : khatmaProgress(khatma, assignments).percent;

  return (
    <Link
      component={AdminRouteLink}
      to={{ name: 'khatma', id: khatma.id }}
      underline="none"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: { xs: 1.5, sm: 2 },
        borderBlockStart: 1,
        borderColor: 'divider',
        py: 2,
      }}
    >
      <KhatmaSeriesArtwork
        variant="avatar"
        imageName={khatma.imageName}
        alt=""
        size={40}
      />
      <Stack
        spacing={1}
        sx={{ flex: 1, minWidth: 0, fontVariantNumeric: 'tabular-nums' }}
      >
        <Typography
          component="span"
          noWrap={wird}
          title={title}
          sx={(theme) => ({
            fontWeight: 800,
            color: !active
              ? 'text.secondary'
              : wird
                ? theme.custom.wirdInk
                : 'text.primary',
            overflowWrap: 'anywhere',
          })}
        >
          {title}
        </Typography>
        {active && !wird && (
          <>
            <Typography component="span" variant="body2" color="text.secondary">
              {strings.admin.roundWord} {toWesternDigits(khatma.roundCount)} ·{' '}
              {strings.admin.waitingCount}{' '}
              {ready
                ? toWesternDigits(roundReaderRecords(assignments).pending.length)
                : '—'}
            </Typography>
            <ProgressBar value={percent} label={title} />
          </>
        )}
      </Stack>
      <Stack sx={{ alignItems: 'flex-end' }}>
        {!active && (
          <StatusChip
            size="small"
            tone="neutral"
            label={wird ? strings.admin.statusArchived : strings.admin.statusCompleted}
          />
        )}
        <Typography
          component="span"
          variant="body2"
          sx={(theme) => ({
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
            color: !active
              ? 'text.secondary'
              : wird
                ? theme.custom.wirdInk
                : 'primary.main',
          })}
        >
          {wird
            ? `${toWesternDigits(khatma.completionCount ?? 0)} ${strings.member.wirdDaysCompleted}`
            : `${toWesternDigits(percent)}٪`}
        </Typography>
      </Stack>
    </Link>
  );
}
