import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { alpha, type Theme } from '@mui/material/styles';
import { memberHash } from '@/app/routing/routes';
import { AppIcon, type AppIconName, type AppIconTone } from '@/components/icons';
import { KhatmaSeriesArtwork, ProgressBar, SurfaceCard } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { formatPageRanges, toWesternDigits } from '@/content/quran/symbols';
import type { ReadingPlace } from '@/domain/readingPlace';
import { pagesCount } from '../khatma/formatting';
import { ReadPagesButton } from '../khatma/ReadPagesButton';
import { useReadingPlace } from '../readingPlace';
import type { KhatmaTodayItem, TodayItem, WirdTodayItem } from './useMemberToday';

/**
 * One series on the member's home. The first one still waiting for them is
 * `featured`: the big card with the silk bookmark and the read button. The
 * rest are compact rows. Either way the card opens the series' own screen and
 * any button under it opens the reader.
 */
export function TodayCard({
  item,
  memberId,
  paused,
  featured,
  appear,
}: {
  item: TodayItem;
  memberId: string;
  paused: boolean;
  featured: boolean;
  appear: number;
}) {
  return item.kind === 'wird' ? (
    <WirdCard
      item={item}
      memberId={memberId}
      paused={paused}
      featured={featured}
      appear={appear}
    />
  ) : (
    <KhatmaCard
      item={item}
      memberId={memberId}
      paused={paused}
      featured={featured}
      appear={appear}
    />
  );
}

function KhatmaCard({
  item,
  memberId,
  paused,
  featured,
  appear,
}: {
  item: KhatmaTodayItem;
  memberId: string;
  paused: boolean;
  featured: boolean;
  appear: number;
}) {
  const { khatma, title, state, chunk, pendingPages } = item;
  const waiting = state === 'pending';
  const place = useReadingPlace(khatma.id, memberId, pendingPages, !waiting);
  const percent = `${toWesternDigits(item.groupPercent)}٪`;
  const groupCaption = (
    <Typography
      variant="caption"
      color="text.secondary"
      sx={{ flex: 'none', fontVariantNumeric: 'tabular-nums' }}
    >
      {strings.member.groupProgress} {percent}
    </Typography>
  );
  const groupBar = (
    <ProgressBar
      value={item.groupPercent}
      label={`${strings.member.groupProgress}: ${title}`}
      valueText={percent}
      // Grows along the featured card's row; a plain full-width bar in a column.
      sx={{ flex: '1 1 auto', height: 6 }}
    />
  );

  if (featured && waiting) {
    return (
      <SurfaceCard
        href={memberHash.khatma(khatma.id)}
        linkLabel={`${strings.member.openKhatma}: ${title}`}
        ribbon="emerald"
        appear={appear}
        actions={
          <ReadPagesButton
            hero
            pulse
            seriesId={khatma.id}
            resumePage={place.resumePage}
          />
        }
        sx={featuredSx('emerald')}
      >
        <Stack spacing={3.5}>
          <SeriesHeading
            featured
            khatma={khatma}
            title={title}
            eyebrow={
              place.resumePage === undefined
                ? strings.member.nextReadingEyebrow
                : strings.member.resumeEyebrow
            }
          >
            <Typography variant="body2" color="text.secondary">
              {chunk
                ? `${strings.member.roundWord} ${toWesternDigits(chunk.round)} · `
                : ''}
              {pagesCount(pendingPages.length)}
              {' · '}
              {formatPageRanges(pendingPages)}
            </Typography>
          </SeriesHeading>
          <ReadSoFar pages={pendingPages} place={place} />
          {/* The group's progress, quieter than the member's own beads. */}
          <Stack
            direction="row"
            spacing={3}
            sx={(theme) => ({
              alignItems: 'center',
              pt: 3,
              borderTop: `1px solid ${theme.palette.divider}`,
            })}
          >
            {groupCaption}
            {groupBar}
          </Stack>
        </Stack>
      </SurfaceCard>
    );
  }

  return (
    <SurfaceCard
      href={memberHash.khatma(khatma.id)}
      linkLabel={`${strings.member.openKhatma}: ${title}`}
      actions={
        place.resumePage === undefined ? undefined : (
          <ReadPagesButton seriesId={khatma.id} resumePage={place.resumePage} />
        )
      }
      appear={appear}
      sx={{ height: '100%' }}
    >
      <Stack spacing={2.5}>
        <SeriesHeading khatma={khatma} title={title} chevron>
          {paused ? (
            <StateLine icon="user-pause">{strings.member.pausedShort}</StateLine>
          ) : waiting ? (
            <StateLine icon="page" tone="gold">
              {strings.member.todayHeading}:{' '}
              <Box
                component="span"
                sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}
              >
                {pagesCount(pendingPages.length)}
              </Box>
            </StateLine>
          ) : state === 'done' ? (
            <StateLine icon="check-circle" tone="success" strong>
              {strings.member.doneToday}
            </StateLine>
          ) : (
            <StateLine icon="clock">{strings.member.awaitingDistribution}</StateLine>
          )}
        </SeriesHeading>
        <Stack spacing={1.5}>
          {groupBar}
          {groupCaption}
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}

function WirdCard({
  item,
  memberId,
  paused,
  featured,
  appear,
}: {
  item: WirdTodayItem;
  memberId: string;
  paused: boolean;
  featured: boolean;
  appear: number;
}) {
  const { khatma: wird, title, pages } = item;
  const waiting = item.state === 'pending';
  const place = useReadingPlace(wird.id, memberId, pages, !waiting);
  const isDua = wird.scope.kind === 'dua';
  const content = isDua ? strings.admin.wirdCustomDua : pagesCount(pages.length);

  if (featured && waiting) {
    return (
      <SurfaceCard
        href={memberHash.khatma(wird.id)}
        linkLabel={`${strings.member.openWird}: ${title}`}
        ribbon="wird"
        tone="wird"
        appear={appear}
        actions={
          <ReadPagesButton
            hero
            pulse
            seriesId={wird.id}
            resumePage={place.resumePage}
            label={isDua ? strings.member.wirdDuaRead : strings.reader.readMyPages}
          />
        }
        sx={featuredSx('wird')}
      >
        <Stack spacing={3.5}>
          <SeriesHeading
            featured
            tone="wird"
            khatma={wird}
            title={title}
            eyebrow={strings.member.wirdBadge}
          >
            <Typography variant="body2" color="text.secondary">
              {content}
              {isDua ? null : (
                <>
                  {' · '}
                  {formatPageRanges(pages)}
                </>
              )}
            </Typography>
          </SeriesHeading>
          {isDua ? null : <ReadSoFar tone="wird" pages={pages} place={place} />}
          <StateLine icon="wird" tone="wird" strong>
            {strings.member.wirdPendingToday}
          </StateLine>
        </Stack>
      </SurfaceCard>
    );
  }

  return (
    <SurfaceCard
      href={memberHash.khatma(wird.id)}
      linkLabel={`${strings.member.openWird}: ${title}`}
      actions={
        place.resumePage === undefined ? undefined : (
          <ReadPagesButton seriesId={wird.id} resumePage={place.resumePage} />
        )
      }
      appear={appear}
      tone="wird"
      sx={{ height: '100%' }}
    >
      <SeriesHeading
        tone="wird"
        khatma={wird}
        title={title}
        eyebrow={strings.member.wirdBadge}
        chevron
      >
        <Typography variant="body2" color="text.secondary">
          {content}
        </Typography>
        {waiting ? (
          <StateLine icon="wird" tone="wird" strong>
            {strings.member.wirdPendingToday}
          </StateLine>
        ) : paused ? (
          <StateLine icon="user-pause">{strings.member.pausedShort}</StateLine>
        ) : (
          <StateLine icon="check-circle" tone="success" strong>
            {strings.member.wirdDoneToday}
          </StateLine>
        )}
      </SeriesHeading>
    </SurfaceCard>
  );
}

/** A soft wash of the tone behind the top of the featured card. */
function featuredSx(tone: 'emerald' | 'wird') {
  return (theme: Theme) => ({
    height: '100%',
    borderColor: alpha(
      tone === 'wird' ? theme.custom.wird : theme.palette.primary.main,
      0.28,
    ),
    backgroundImage: `radial-gradient(130% 90% at 100% 0%, ${
      tone === 'wird' ? theme.custom.wirdSoft : theme.custom.emeraldSoft
    } 0%, ${alpha(theme.palette.background.paper, 0)} 62%)`,
    boxShadow: theme.custom.floatShadow,
  });
}

/** Artwork, an optional small eyebrow, the series title, and lines under it. */
function SeriesHeading({
  khatma,
  title,
  eyebrow,
  tone = 'emerald',
  featured = false,
  chevron = false,
  children,
}: {
  khatma: { imageName?: string };
  title: string;
  eyebrow?: string;
  tone?: 'emerald' | 'wird';
  featured?: boolean;
  chevron?: boolean;
  children?: ReactNode;
}) {
  return (
    <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
      <KhatmaSeriesArtwork
        variant="avatar"
        imageName={khatma.imageName}
        alt={`${strings.admin.seriesImageAlt}: ${title}`}
        size={featured ? 72 : 52}
      />
      <Stack
        spacing={featured ? 1 : 0.75}
        // The featured card keeps the corner clear for its ribbon.
        sx={{ flex: 1, minWidth: 0, pe: featured ? 9 : 0 }}
      >
        {eyebrow ? (
          <Typography
            variant="caption"
            sx={(theme) => ({
              fontWeight: 700,
              color: tone === 'wird' ? theme.custom.wirdInk : 'primary.main',
            })}
          >
            {eyebrow}
          </Typography>
        ) : null}
        <Typography
          component="h2"
          variant={featured ? 'h3' : 'subtitle1'}
          sx={{
            minWidth: 0,
            fontWeight: 800,
            fontSize: featured ? '1.3125rem' : undefined,
            lineHeight: 1.35,
            overflowWrap: 'anywhere',
          }}
        >
          {title}
        </Typography>
        {children}
      </Stack>
      {chevron ? (
        <Box
          sx={{ flex: 'none', display: 'flex', color: 'text.secondary', opacity: 0.7 }}
        >
          <AppIcon name="chevron-left" size={20} />
        </Box>
      ) : null}
    </Stack>
  );
}

/** One line of state with its icon: waiting, done, or between rounds. */
function StateLine({
  icon,
  tone = 'current',
  strong = false,
  children,
}: {
  icon: AppIconName;
  tone?: AppIconTone;
  strong?: boolean;
  children: ReactNode;
}) {
  return (
    <Typography
      variant="body2"
      sx={(theme) => ({
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        fontWeight: strong ? 700 : 400,
        color:
          tone === 'success'
            ? theme.palette.success.dark
            : tone === 'wird'
              ? theme.custom.wirdInk
              : tone === 'gold'
                ? 'text.primary'
                : 'text.secondary',
      })}
    >
      <AppIcon name={icon} size={18} tone={tone} sx={{ flex: 'none' }} />
      <Box component="span" sx={{ minWidth: 0 }}>
        {children}
      </Box>
    </Typography>
  );
}

/** Above this many pages the per-page beads become one plain bar. */
const MAX_BEADS = 24;

/**
 * How far the member is through this set on this device: one bead per page,
 * filled once turned past, the page they stopped on ringed.
 */
function ReadSoFar({
  pages,
  place,
  tone = 'emerald',
}: {
  pages: readonly number[];
  place: ReadingPlace;
  tone?: 'emerald' | 'wird';
}) {
  if (pages.length === 0) return null;
  const read = new Set(place.readPages);
  const label = `${strings.member.readSoFar} ${toWesternDigits(read.size)} ${strings.member.ofWord} ${toWesternDigits(pages.length)}`;
  return (
    <Stack direction="row" spacing={3} sx={{ alignItems: 'center' }}>
      {pages.length <= MAX_BEADS ? (
        <Box
          aria-hidden="true"
          data-read-beads=""
          sx={{ flex: 1, display: 'flex', gap: '4px', minWidth: 0 }}
        >
          {pages.map((page) => (
            <Box
              key={page}
              component="span"
              data-bead={
                page === place.lastPage ? 'here' : read.has(page) ? 'read' : 'unread'
              }
              sx={(theme) => {
                const ink =
                  tone === 'wird' ? theme.custom.wird : theme.palette.primary.main;
                return {
                  flex: 1,
                  height: 8,
                  borderRadius: 4,
                  bgcolor: read.has(page) ? ink : theme.custom.cellRem,
                  boxShadow:
                    page === place.lastPage ? `0 0 0 2px ${theme.custom.gold}` : 'none',
                  transition: `background-color ${theme.custom.motion.base} ${theme.custom.motion.easing}`,
                };
              }}
            />
          ))}
        </Box>
      ) : (
        <ProgressBar
          value={(read.size / pages.length) * 100}
          label={label}
          valueText={label}
          sx={{ flex: 1 }}
        />
      )}
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ flex: 'none', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}
      >
        {label}
      </Typography>
    </Stack>
  );
}
