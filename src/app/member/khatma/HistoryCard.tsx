import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Box, Typography } from '@mui/material';
import { CollapsibleCard, StatusChip } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { toWesternDigits } from '@/content/quran/symbols';
import { seriesTitle } from '@/domain/series';
import type { Khatma } from '@/domain/types';
import { formatCompletedDate } from './formatting';

export function HistoryCard({ khatmas }: { khatmas: readonly Khatma[] }) {
  // Local disclosure — the design (2a) keeps series history collapsed.
  const [open, setOpen] = useState(false);
  return (
    <CollapsibleCard
      title={
        <Box
          component="span"
          sx={{ display: 'inline-flex', alignItems: 'center', gap: 1.5 }}
        >
          <AppIcon
            name="history"
            size={20}
            tone="primary"
            sx={{ color: 'primary.main' }}
          />
          <Box component="span">{strings.member.historyHeading}</Box>
        </Box>
      }
      open={open}
      onOpenChange={setOpen}
      appear={2}
      summaryEnd={<StatusChip tone="primary" label={toWesternDigits(khatmas.length)} />}
    >
      {khatmas.map((khatma) => (
        <Box
          key={khatma.id}
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 3,
            py: 2.5,
            borderTop: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography variant="body2" color="text.secondary">
            {seriesTitle(khatma, toWesternDigits)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {strings.member.completedOn} {formatCompletedDate(khatma.completedAt)}
          </Typography>
        </Box>
      ))}
    </CollapsibleCard>
  );
}
