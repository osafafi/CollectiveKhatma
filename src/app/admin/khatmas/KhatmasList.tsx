import { useState } from 'react';
import { Link, Stack, Typography } from '@mui/material';
import { selectAssignmentsForKhatma, useAppSelector } from '@/app/store';
import { AdminRouteLink } from '@/app/routing/RouteLink';
import {
  CollapsibleCard,
  KhatmaSeriesArtwork,
  StatusChip,
} from '@/components/primitives';
import { toWesternDigits } from '@/content/quran/symbols';
import { strings } from '@/content/strings.ar';
import { khatmaProgress } from '@/domain/progress';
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
        <Stack sx={{ '& > :first-of-type': { borderTop: 0 } }}>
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
        borderTop: 1,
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
      <Typography
        component="span"
        noWrap={wird}
        title={wird ? title : undefined}
        sx={(theme) => ({
          flex: '1 1 0',
          minWidth: 0,
          fontWeight: 600,
          color: wird ? theme.custom.wirdInk : 'primary.main',
          overflowWrap: wird ? undefined : 'anywhere',
        })}
      >
        {title}
      </Typography>
      <Stack
        direction={wird ? 'column' : 'row'}
        spacing={wird ? 0.5 : 1}
        sx={{ flexShrink: 0, alignItems: wird ? 'flex-end' : 'center' }}
      >
        <StatusChip
          size="small"
          tone={khatma.status === 'active' ? (wird ? 'wird' : 'primary') : 'neutral'}
          label={
            khatma.status === 'active'
              ? strings.admin.statusActive
              : wird
                ? strings.admin.statusArchived
                : strings.admin.statusCompleted
          }
        />
        <Typography
          component="span"
          variant={wird ? 'caption' : 'body2'}
          color="text.secondary"
          noWrap
          sx={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {wird
            ? `${toWesternDigits(khatma.completionCount ?? 0)} ${strings.member.wirdDaysCompleted}`
            : `${toWesternDigits(percent)}٪`}
        </Typography>
      </Stack>
    </Link>
  );
}
