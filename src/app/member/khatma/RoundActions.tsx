import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { Stack, Typography } from '@mui/material';
import { ReleasedChunkError } from '@/app/operations';
import { useFinishWithDailyDua } from '../useFinishWithDailyDua';
import { AppButton, NoticeBanner } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import type { RoundChunk } from '@/domain/types';
import { ReadPagesButton } from './ReadPagesButton';

interface RoundActionsProps {
  khatmaId: string;
  memberId: string;
  chunk: RoundChunk;
  storedDone: boolean;
  /** Where the member stopped on this device, for the resume button. */
  resumePage: number | undefined;
  activeSeriesKhatmaIds: readonly string[];
}

export function RoundActions({
  khatmaId,
  memberId,
  chunk,
  storedDone,
  resumePage,
  activeSeriesKhatmaIds,
}: RoundActionsProps) {
  const finish = useFinishWithDailyDua({
    khatmaId,
    memberId,
    round: chunk.round,
    activeSeriesKhatmaIds,
  });
  const done = storedDone || finish.isDone;

  if (done) {
    return (
      <NoticeBanner
        icon={<CheckRoundedIcon fontSize="inherit" />}
        tone="success"
        sx={{ textAlign: 'center', fontWeight: 600 }}
      >
        {strings.member.doneToday}
      </NoticeBanner>
    );
  }

  // Held on this device, not saved to the group — so not the success banner.
  if (finish.isQueued) {
    return (
      <NoticeBanner tone="warning" role="status" sx={{ textAlign: 'center' }}>
        {strings.member.queuedFinish}
      </NoticeBanner>
    );
  }

  const error =
    finish.error instanceof ReleasedChunkError
      ? strings.member.releasedNote
      : finish.error
        ? strings.member.saveError
        : null;

  return (
    <Stack
      spacing={2}
      useFlexGap
      sx={{
        display: 'grid',
        gridTemplateRows: 'repeat(2, 1fr)',
        gridTemplateColumns: 'minmax(0, 1fr)',
      }}
    >
      <ReadPagesButton hero seriesId={khatmaId} resumePage={resumePage} />
      <AppButton
        hero
        gold
        aria-busy={finish.isPending}
        startIcon={<CheckRoundedIcon />}
        disabled={finish.isPending}
        onClick={finish.run}
      >
        {strings.member.finishedToday}
      </AppButton>
      {error ? (
        <Typography role="alert" color="error.main" sx={{ textAlign: 'center' }}>
          {error}
        </Typography>
      ) : null}
    </Stack>
  );
}
