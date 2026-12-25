import { Stack, Typography } from '@mui/material';
import { shallowEqual } from 'react-redux';
import {
  selectAssignmentByMemberId,
  selectKhatmas,
  selectWirdCompletions,
  useAppSelector,
} from '@/app/store';
import { memberHash } from '@/app/routing/routes';
import { AppIcon } from '@/components/icons';
import {
  KhatmaSeriesArtwork,
  StatusChip,
  SurfaceCard,
  appearSx,
} from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import { currentChunk } from '@/domain/progress';
import { seriesTitle } from '@/domain/series';
import type { ReadingPlace } from '@/domain/readingPlace';
import type { Khatma, RoundChunk } from '@/domain/types';
import { AssignedPageTiles } from './khatma/AssignedPageTiles';
import { pagesCount } from './khatma/formatting';
import { ReadPagesButton } from './khatma/ReadPagesButton';
import { useReadingPlace } from './readingPlace';
import { useMemberIdentity } from './memberIdentityContext';
import { isKhatma, isWird, wirdCompletedOn } from '@/domain/wird';
import { useLocalDate } from './useLocalDate';

/** Personal-page shortcut to every unread assignment across the member's khatmas. */
export function PendingAssignmentsCard() {
  const { memberId, member } = useMemberIdentity();
  const today = useLocalDate();
  // A paused member cannot open or complete a Wird, so it is not pending.
  const paused = member ? !member.enabled : false;
  const khatmas = useAppSelector(selectKhatmas);
  const activeKhatmas = khatmas.filter(
    (khatma) =>
      isKhatma(khatma) &&
      khatma.status === 'active' &&
      khatma.memberIds.includes(memberId),
  );
  const activeWirds = khatmas.filter(
    (series) =>
      isWird(series) && series.status === 'active' && series.memberIds.includes(memberId),
  );
  const assignments = useAppSelector(
    (state) =>
      activeKhatmas.map((khatma) =>
        selectAssignmentByMemberId(state, khatma.id, memberId),
      ),
    shallowEqual,
  );
  const pending = activeKhatmas.flatMap((khatma, index) => {
    const assignment = assignments[index];
    const chunk = assignment ? currentChunk(assignment) : undefined;
    return chunk ? [{ khatma, chunk }] : [];
  });
  const wirdCompletions = useAppSelector(
    (state) => activeWirds.map((wird) => selectWirdCompletions(state, wird.id)),
    shallowEqual,
  );
  const pendingWirds = paused
    ? []
    : activeWirds.filter(
        (_wird, index) => !wirdCompletedOn(wirdCompletions[index] ?? [], memberId, today),
      );

  return (
    <Stack
      component="section"
      spacing={3}
      aria-labelledby="pending-assignments-heading"
      sx={appearSx(0)}
    >
      <Typography id="pending-assignments-heading" component="h2" variant="h3">
        {strings.personal.pendingAssignmentsHeading}
      </Typography>
      {pending.length === 0 && pendingWirds.length === 0 ? (
        <SurfaceCard>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <AppIcon
              name="check-circle"
              tone="success"
              sx={{ color: 'success.main', flex: 'none' }}
            />
            <Typography color="text.secondary">
              {strings.personal.noPendingAssignments}
            </Typography>
          </Stack>
        </SurfaceCard>
      ) : (
        <Stack spacing={3}>
          {pending.map(({ khatma, chunk }) => (
            <PendingAssignmentEntry
              key={khatma.id}
              khatma={khatma}
              chunk={chunk}
              memberId={memberId}
              paused={paused}
            />
          ))}
          {pendingWirds.map((wird) => (
            <PendingWirdEntry key={wird.id} wird={wird} memberId={memberId} />
          ))}
        </Stack>
      )}
    </Stack>
  );
}

function PendingWirdEntry({ wird, memberId }: { wird: Khatma; memberId: string }) {
  const title = seriesTitle(wird, toWesternDigits);
  const pages = wird.scope.kind === 'dua' ? NO_PAGES : wird.remainingPages;
  // Listed only while today's Wird is still open, so it is never finished here.
  const place = useReadingPlace(wird.id, memberId, pages, false);
  return (
    <SurfaceCard
      href={memberHash.khatmaRead(wird.id)}
      linkLabel={`${strings.member.openWird}: ${title}`}
      actions={
        pages.length > 0 ? (
          <EntryActions seriesId={wird.id} pages={pages} place={place} tone="wird" />
        ) : undefined
      }
      tone="wird"
      sx={{ height: '100%' }}
    >
      <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
        <KhatmaSeriesArtwork
          variant="avatar"
          imageName={wird.imageName}
          alt={`${strings.admin.seriesImageAlt}: ${title}`}
          size={62}
        />
        <Stack
          direction="row"
          spacing={2}
          sx={{ flex: 1, alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Typography
            component="h3"
            variant="subtitle1"
            sx={{ minWidth: 0, fontWeight: 800, overflowWrap: 'anywhere' }}
          >
            {title}
          </Typography>
          <StatusChip
            tone="wird"
            label={
              wird.scope.kind === 'dua'
                ? strings.admin.wirdCustomDua
                : pagesCount(pages.length)
            }
          />
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}

/**
 * The card opens the reader where the member left off; each page tile below it
 * opens the reader on that page instead.
 */
function PendingAssignmentEntry({
  khatma,
  chunk,
  memberId,
  paused,
}: {
  khatma: Khatma;
  chunk: RoundChunk;
  memberId: string;
  paused: boolean;
}) {
  const title = seriesTitle(khatma, toWesternDigits);
  // Only pending chunks are listed, so the round is never finished here; a
  // paused member cannot open their pages, so nothing offers to resume them.
  const place = useReadingPlace(khatma.id, memberId, chunk.pages, paused);

  return (
    <SurfaceCard
      href={memberHash.khatmaRead(khatma.id)}
      linkLabel={`${strings.reader.readMyPages}: ${title}`}
      actions={<EntryActions seriesId={khatma.id} pages={chunk.pages} place={place} />}
      sx={{ height: '100%' }}
    >
      <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
        <KhatmaSeriesArtwork
          variant="avatar"
          imageName={khatma.imageName}
          alt={`${strings.admin.seriesImageAlt}: ${title}`}
          size={62}
        />
        <Stack
          direction="row"
          spacing={2}
          sx={{
            flex: 1,
            minWidth: 0,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography
            component="h3"
            variant="subtitle1"
            sx={{ minWidth: 0, fontWeight: 800, overflowWrap: 'anywhere' }}
          >
            {title}
          </Typography>
          <StatusChip tone="accent" label={pagesCount(chunk.pages.length)} />
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}

const NO_PAGES: readonly number[] = [];

/**
 * Below an entry's card link: once the member has started, a resume button
 * naming the page they stopped on; then the page tiles showing what they read.
 */
function EntryActions({
  seriesId,
  pages,
  place,
  tone,
}: {
  seriesId: string;
  pages: readonly number[];
  place: ReadingPlace;
  tone?: 'wird';
}) {
  return (
    <Stack spacing={2}>
      {place.resumePage !== undefined ? (
        <ReadPagesButton seriesId={seriesId} resumePage={place.resumePage} />
      ) : null}
      <AssignedPageTiles khatmaId={seriesId} pages={pages} place={place} tone={tone} />
    </Stack>
  );
}
