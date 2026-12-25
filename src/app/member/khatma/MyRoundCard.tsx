import { AppIcon } from '@/components/icons';
import { Box, Stack, Typography } from '@mui/material';
import { SurfaceCard } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { isRoundDone, latestReadableChunk } from '@/domain/progress';
import type { ReadingPlace } from '@/domain/readingPlace';
import type { Assignment, Khatma } from '@/domain/types';
import { useReadingPlace } from '../readingPlace';
import { AssignedPageTiles } from './AssignedPageTiles';
import { pagesCount } from './formatting';
import { RoundActions } from './RoundActions';

interface MyRoundCardProps {
  khatma: Khatma;
  assignment: Assignment;
  memberId: string;
  activeSeriesKhatmaIds: readonly string[];
}

export function MyRoundCard({
  khatma,
  assignment,
  memberId,
  activeSeriesKhatmaIds,
}: MyRoundCardProps) {
  const chunk = latestReadableChunk(assignment);
  const storedDone = chunk ? isRoundDone(assignment, chunk.round) : false;
  const place = useReadingPlace(
    khatma.id,
    memberId,
    chunk?.pages ?? NO_PAGES,
    storedDone,
  );
  if (!chunk) {
    return (
      <SurfaceCard title={<RoundCardTitle />} appear={0}>
        <Typography color="text.secondary">
          {strings.member.awaitingDistribution}
        </Typography>
      </SurfaceCard>
    );
  }

  return (
    <SurfaceCard
      title={<RoundCardTitle />}
      appear={0}
      ribbon={storedDone ? 'gold' : 'emerald'}
    >
      <PagesRow khatmaId={khatma.id} pages={chunk.pages} place={place} />
      <RoundActions
        key={`${khatma.id}:${chunk.round}:${chunk.pages.join(',')}`}
        khatmaId={khatma.id}
        memberId={memberId}
        chunk={chunk}
        storedDone={storedDone}
        resumePage={place.resumePage}
        activeSeriesKhatmaIds={activeSeriesKhatmaIds}
      />
    </SurfaceCard>
  );
}

function RoundCardTitle() {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}>
      <AppIcon name="mushaf" size={20} tone="primary" sx={{ color: 'primary.main' }} />
      <Box component="span">{strings.member.todayHeading}</Box>
    </Box>
  );
}

const NO_PAGES: readonly number[] = [];

function PagesRow({
  khatmaId,
  pages,
  place,
}: {
  khatmaId: string;
  pages: readonly number[];
  place: ReadingPlace;
}) {
  return (
    <Stack spacing={2}>
      <Typography sx={{ fontWeight: 600 }}>{pagesCount(pages.length)}</Typography>
      <AssignedPageTiles khatmaId={khatmaId} pages={pages} place={place} />
    </Stack>
  );
}
