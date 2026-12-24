import { useState } from 'react';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import SpaRoundedIcon from '@mui/icons-material/SpaRounded';
import { Box, Stack, Typography } from '@mui/material';
import {
  CollapsibleCard,
  NoticeBanner,
  StatusChip,
  SurfaceCard,
} from '@/components/primitives';
import { formatPageRanges, toWesternDigits } from '@/content/quran/symbols';
import { strings } from '@/content/strings.ar';
import type { Khatma, WirdCompletion } from '@/domain/types';
import { wirdCompletedOn } from '@/domain/wird';
import { SERIES_HERO_OVERLAP, SeriesLandingHero } from '../SeriesLandingHero';
import { AssignedPageTiles } from '../khatma/AssignedPageTiles';
import { useReadingPlace } from '../readingPlace';
import { WirdFinishAction } from './WirdFinishAction';
import { useLocalDate } from '../useLocalDate';

export function WirdLandingContent({
  wird,
  completions,
  memberId,
  paused,
}: {
  wird: Khatma;
  completions: readonly WirdCompletion[];
  memberId: string;
  paused: boolean;
}) {
  const date = useLocalDate();
  const contentKind = wird.scope.kind === 'dua' ? 'dua' : 'quran';
  const pages = contentKind === 'quran' ? wird.remainingPages : [];
  const done = wirdCompletedOn(completions, memberId, date);
  const place = useReadingPlace(wird.id, memberId, pages, done || paused);
  // A notice is see-through, so one that leads the page stays clear of the hero.
  const noticeLeads = wird.status !== 'active' || paused;
  return (
    <Stack component="section" data-react-surface="member" data-route="wird">
      <SeriesLandingHero series={wird} overlapped={!noticeLeads}>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <StatusChip tone="wird" label={strings.member.wirdBadge} />
          <Typography variant="body2" sx={{ opacity: 0.9 }}>
            {strings.member.wirdDaysCompleted}:{' '}
            {toWesternDigits(wird.completionCount ?? 0)}
          </Typography>
        </Stack>
      </SeriesLandingHero>

      <Stack
        spacing={4}
        sx={{
          mt: noticeLeads ? 4 : -SERIES_HERO_OVERLAP,
          position: 'relative',
          zIndex: 1,
        }}
      >
        {wird.status !== 'active' ? (
          <NoticeBanner tone="primary">{strings.member.wirdArchived}</NoticeBanner>
        ) : paused ? (
          <NoticeBanner tone="primary" sx={{ textAlign: 'center' }}>
            {strings.member.pausedNote}
          </NoticeBanner>
        ) : (
          <SurfaceCard title={<WirdTitle />} appear={0}>
            <Stack spacing={3}>
              {contentKind === 'dua' ? (
                <Typography className="quran-text" sx={{ whiteSpace: 'pre-wrap' }}>
                  {wird.wirdDuaText}
                </Typography>
              ) : (
                <>
                  <Typography sx={{ fontWeight: 600 }}>
                    {toWesternDigits(pages.length)} {strings.member.pagesWord} ·{' '}
                    {formatPageRanges(pages)}
                  </Typography>
                  <AssignedPageTiles
                    khatmaId={wird.id}
                    pages={pages}
                    tone="wird"
                    place={place}
                  />
                </>
              )}
              <WirdFinishAction
                wirdId={wird.id}
                memberId={memberId}
                date={date}
                contentKind={contentKind}
                pages={pages}
                storedDone={done}
                resumePage={place.resumePage}
              />
            </Stack>
          </SurfaceCard>
        )}
        <WirdHistoryCard
          completions={completions.filter((entry) => entry.memberId === memberId)}
        />
      </Stack>
    </Stack>
  );
}

function WirdTitle() {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}>
      <SpaRoundedIcon sx={(theme) => ({ color: theme.custom.wird })} fontSize="small" />
      <Box component="span">{strings.member.wirdTodayHeading}</Box>
    </Box>
  );
}

function WirdHistoryCard({ completions }: { completions: readonly WirdCompletion[] }) {
  const [open, setOpen] = useState(false);
  const entries = [...completions].sort(
    (left, right) => right.completedAt - left.completedAt,
  );
  return (
    <CollapsibleCard
      title={
        <Box
          component="span"
          sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}
        >
          <HistoryRoundedIcon
            sx={(theme) => ({ color: theme.custom.wird })}
            fontSize="small"
          />
          <Box component="span">{strings.admin.wirdCompletionLogHeading}</Box>
        </Box>
      }
      open={open}
      onOpenChange={setOpen}
      summaryEnd={<StatusChip tone="wird" label={toWesternDigits(entries.length)} />}
    >
      {entries.length === 0 ? (
        <Typography color="text.secondary">
          {strings.admin.wirdCompletionLogEmpty}
        </Typography>
      ) : (
        <Stack component="ul" spacing={0} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {entries.map((entry) => (
            <Box
              component="li"
              key={entry.id}
              sx={{ py: 2, borderTop: 1, borderColor: 'divider' }}
            >
              <Typography variant="body2">
                {entry.contentKind === 'dua'
                  ? strings.admin.wirdCustomDua
                  : formatPageRanges(entry.pages)}
              </Typography>
              <Typography
                component="bdi"
                dir="ltr"
                variant="caption"
                color="text.secondary"
              >
                {formatCompletionTimestamp(entry.completedAt)}
              </Typography>
            </Box>
          ))}
        </Stack>
      )}
    </CollapsibleCard>
  );
}

function formatCompletionTimestamp(ms: number): string {
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ar', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}
