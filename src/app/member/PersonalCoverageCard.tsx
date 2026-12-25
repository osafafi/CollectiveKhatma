import { useEffect, useMemo, useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { CollapsibleCard } from '@/components/primitives';
import { getQuranIndex } from '@/content/quran/loader';
import { toWesternDigits } from '@/content/quran/symbols';
import { strings } from '@/content/strings.ar';
import {
  currentCoveragePages,
  juzBlocks,
  personalCoverage,
  type JuzBlock,
  type PersonalCoverageInput,
} from '@/domain/personalCoverage';
import { QURAN_TOTAL_PAGES } from '@/domain/progress';
import { TOKENS } from '@/theme/tokens';

const copy = strings.personal;

interface Props extends PersonalCoverageInput {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function ratio(count: number, total: number) {
  return `${toWesternDigits(count)} / ${toWesternDigits(total)}`;
}

export function PersonalCoverageCard({ open, onOpenChange, ...input }: Props) {
  const theme = useTheme();
  const colors = TOKENS[theme.palette.mode];
  const { memberId, assignments, wirdCompletions, cyclePages, completedCycles } = input;
  const coverage = useMemo(
    () =>
      open
        ? personalCoverage({
            memberId,
            assignments,
            wirdCompletions,
            cyclePages,
            completedCycles,
          })
        : null,
    [open, memberId, assignments, wirdCompletions, cyclePages, completedCycles],
  );
  const count = coverage?.coveredCount ?? currentCoveragePages(cyclePages).size;

  return (
    <CollapsibleCard
      title={copy.coverageTitle}
      icon="grid"
      headingComponent="h2"
      open={open}
      onOpenChange={onOpenChange}
      summaryEnd={
        <Typography
          component="span"
          variant="caption"
          dir="ltr"
          sx={{
            bgcolor: colors.coverageSoft,
            color: colors.coverageInk,
            borderRadius: `${theme.custom.radii.pill}px`,
            px: 2,
            py: 0.5,
            fontWeight: 800,
            whiteSpace: 'nowrap',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {ratio(count, QURAN_TOTAL_PAGES)}
        </Typography>
      }
    >
      {coverage && <CoverageMap key={memberId} coverage={coverage} />}
    </CollapsibleCard>
  );
}

function pageLabel(page: number, reads: number) {
  return copy.coveragePage
    .replace('{page}', toWesternDigits(page))
    .replace('{count}', toWesternDigits(reads));
}

const legend = {
  never: copy.coverageNever,
  previous: copy.coveragePrevious,
  current: copy.coverageCurrent,
};

function CoverageMap({ coverage }: { coverage: ReturnType<typeof personalCoverage> }) {
  const { covered, reads, coveredCount, completedCycles } = coverage;
  const [blocks, setBlocks] = useState<JuzBlock[] | 'error' | null>(null);
  const [selected, setSelected] = useState<number>();
  const colors = TOKENS[useTheme().palette.mode];

  useEffect(() => {
    let active = true;
    getQuranIndex()
      .then((index) => {
        if (active) setBlocks(juzBlocks(index.juzToPages));
      })
      .catch(() => {
        if (active) setBlocks('error');
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Stack
      spacing={3}
      sx={{
        '& [data-coverage]': {
          borderRadius: '50%',
          aspectRatio: '1',
          boxSizing: 'border-box',
          border: 0,
          p: 0,
        },
        '& [data-coverage="never"]': {
          background: 'none',
          border: `1px solid ${colors.coverage}`,
        },
        '& [data-coverage="previous"]': {
          bgcolor: colors.coverageSoft,
          color: colors.coverageInk,
        },
        '& [data-coverage="current"]': {
          bgcolor: colors.coverage,
          color: colors.coverageOn,
        },
      }}
    >
      <Typography variant="body2">
        {copy.coverageSummary.replace('{count}', toWesternDigits(coveredCount))}
        {completedCycles > 0 &&
          ' ' + copy.coverageCycles.replace('{count}', toWesternDigits(completedCycles))}
      </Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
        {Object.entries(legend).map(([state, label]) => (
          <Typography
            key={state}
            variant="caption"
            sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
          >
            <Box component="span" aria-hidden data-coverage={state} sx={{ width: 14 }} />
            {label}
          </Typography>
        ))}
      </Box>
      <Typography role="status" aria-live="polite" variant="body2" color="text.secondary">
        {blocks === null
          ? copy.coverageLoading
          : blocks === 'error'
            ? copy.coverageError
            : selected === undefined
              ? copy.coverageHint
              : copy.coverageDetail
                  .replace('{page}', pageLabel(selected, reads[selected - 1]!))
                  .replace(
                    '{state}',
                    covered[selected - 1] ? copy.coverageCurrent : copy.coverageOutside,
                  )}
      </Typography>
      {Array.isArray(blocks) && (
        <Box
          component="ul"
          role="list"
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
            gap: 4,
            listStyle: 'none',
            p: 0,
          }}
        >
          {blocks.map(({ juz, pages }) => {
            const title = copy.coverageJuz.replace('{juz}', toWesternDigits(juz));
            const count = pages.filter((page) => covered[page - 1]).length;
            const label = copy.coverageJuzLabel
              .replace('{juz}', title)
              .replace('{count}', toWesternDigits(count))
              .replace('{total}', toWesternDigits(pages.length));
            return (
              <li key={juz} tabIndex={0} aria-label={label}>
                <Typography
                  component="h3"
                  variant="body2"
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontWeight: 800,
                    mb: 1,
                  }}
                >
                  {title}
                  <bdi dir="ltr">{ratio(count, pages.length)}</bdi>
                </Typography>
                <Box
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(26px, 1fr))',
                    gap: '3px',
                    '& button': {
                      width: '100%',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      fontSize: '11px',
                      fontWeight: 700,
                      fontVariantNumeric: 'tabular-nums',
                      minWidth: 0,
                    },
                    '& button[aria-pressed="true"]': {
                      outline: `2px solid ${colors.coverage}`,
                      outlineOffset: '1px',
                    },
                  }}
                >
                  {pages.map((page) => {
                    const times = reads[page - 1]!;
                    return (
                      <button
                        key={page}
                        type="button"
                        tabIndex={-1}
                        aria-label={pageLabel(page, times)}
                        aria-pressed={selected === page}
                        onClick={() => setSelected(page)}
                        data-coverage={
                          covered[page - 1] ? 'current' : times ? 'previous' : 'never'
                        }
                      >
                        {times ? toWesternDigits(times) : null}
                      </button>
                    );
                  })}
                </Box>
              </li>
            );
          })}
        </Box>
      )}
    </Stack>
  );
}
