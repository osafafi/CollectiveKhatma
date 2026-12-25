import { MemberName } from '../MemberName';
import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { toWesternDigits } from '@/content/quran/symbols';
import { Box, ButtonBase, Typography } from '@mui/material';
import { JuzCapacitySelect } from '@/app/admin/JuzCapacitySelect';
import { SurahCapacitySelect } from '@/app/admin/SurahCapacitySelect';
import { AppTextField } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import type { Surah } from '@/content/quran/types';
import type { MemberCapacity, Person } from '@/domain/types';
import { toCount } from './createKhatmaDraft';

interface CreateKhatmaCapacityRowProps {
  person: Person;
  capacity: MemberCapacity;
  surahs: readonly Surah[] | null;
  onChange: (patch: Partial<MemberCapacity>) => void;
}

/** Loose pages, one selected Surah, and one selected Juz for a member. */
export function CreateKhatmaCapacityRow({
  person,
  capacity,
  surahs,
  onChange,
}: CreateKhatmaCapacityRowProps) {
  const [expanded, setExpanded] = useState(false);
  const summary = [
    capacity.pages && toWesternDigits(capacity.pages) + ' ' + strings.admin.capacityPages,
    capacity.surahs &&
      (surahs?.find((s) => s.id === capacity.surahs)?.name ??
        strings.admin.capacitySurahs + ' ' + toWesternDigits(capacity.surahs)),
    capacity.juz && strings.reader.juz + ' ' + toWesternDigits(capacity.juz),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <Box sx={{ borderBlockStart: '1px solid', borderColor: 'divider' }}>
      <ButtonBase
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
        sx={{
          width: '100%',
          minHeight: 48,
          gap: 2,
          textAlign: 'start',
          overflowWrap: 'anywhere',
        }}
      >
        <Typography component="span" sx={{ fontWeight: 700, flex: 1 }}>
          <MemberName person={person} />
        </Typography>
        <Typography component="span" variant="body2" color="text.secondary">
          {summary || strings.admin.none}
        </Typography>
        <AppIcon name={expanded ? 'chevron-up' : 'chevron-down'} size={18} />
      </ButtonBase>
      {expanded && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, py: 3 }}>
          <AppTextField
            type="number"
            label={strings.admin.capacityPages}
            value={String(capacity.pages)}
            fieldWidth={96}
            onChange={(event) => onChange({ pages: toCount(event.target.value) })}
            slotProps={{ htmlInput: { min: 0, inputMode: 'numeric' } }}
          />
          <SurahCapacitySelect
            surahs={surahs}
            value={capacity.surahs}
            onChange={(surahId) => onChange({ surahs: surahId })}
          />
          <JuzCapacitySelect
            value={capacity.juz}
            onChange={(juzNumber) => onChange({ juz: juzNumber })}
          />
        </Box>
      )}
    </Box>
  );
}
