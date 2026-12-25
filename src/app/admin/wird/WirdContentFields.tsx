import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Box, Stack, Typography } from '@mui/material';
import {
  AppButton,
  StatusChip,
  AppCheckboxField,
  AppSelectField,
  AppTextField,
  type SelectOption,
} from '@/components/primitives';
import type { Surah } from '@/content/quran/types';
import { toWesternDigits } from '@/content/quran/symbols';
import { strings } from '@/content/strings.ar';
import type { WirdContentDraft, WirdMode } from './wirdContentDraft';

const JUZ_NUMBERS = Array.from({ length: 30 }, (_, index) => index + 1);

/** Mutually exclusive Wird content picker shared by the create and edit forms. */
export function WirdContentFields({
  draft,
  surahs,
  onChange,
}: {
  draft: WirdContentDraft;
  surahs: readonly Surah[] | null;
  onChange: (draft: WirdContentDraft) => void;
}) {
  const modeOptions: SelectOption[] = [
    { value: 'surahs', label: strings.admin.wirdSurahs },
    { value: 'juz', label: strings.admin.wirdJuz },
    { value: 'dua', label: strings.admin.wirdCustomDua },
  ];
  const toggle = (key: 'surahIds' | 'juzIds', id: number, checked: boolean) => {
    const next = new Set(draft[key]);
    if (checked) next.add(id);
    else next.delete(id);
    onChange({ ...draft, [key]: next });
  };

  return (
    <Stack spacing={2}>
      <AppSelectField
        label={strings.admin.wirdContentType}
        value={draft.mode}
        options={modeOptions}
        onChange={(value) => onChange({ ...draft, mode: value as WirdMode })}
      />
      {draft.mode !== 'dua' ? (
        <UnitPicker
          key={draft.mode}
          isSurah={draft.mode === 'surahs'}
          surahs={surahs}
          selected={draft.mode === 'surahs' ? draft.surahIds : draft.juzIds}
          toggle={(id, checked) =>
            toggle(draft.mode === 'surahs' ? 'surahIds' : 'juzIds', id, checked)
          }
        />
      ) : (
        <AppTextField
          label={strings.admin.wirdDuaLabel}
          value={draft.duaText}
          multiline
          minRows={8}
          onChange={(event) => onChange({ ...draft, duaText: event.target.value })}
        />
      )}
    </Stack>
  );
}

function UnitPicker({
  isSurah,
  surahs,
  selected,
  toggle,
}: {
  isSurah: boolean;
  surahs: readonly Surah[] | null;
  selected: ReadonlySet<number>;
  toggle: (id: number, checked: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const options = isSurah
    ? (surahs ?? []).map((s) => ({
        id: s.id,
        label: toWesternDigits(s.id) + '. ' + s.name,
      }))
    : JUZ_NUMBERS.map((id) => ({
        id,
        label: strings.reader.juz + ' ' + toWesternDigits(id),
      }));
  const matches = options.filter((o) => o.label.includes(query.trim()));
  const search = isSurah ? strings.admin.findSurah : strings.admin.findJuz;
  return (
    <Stack spacing={2}>
      {selected.size > 0 && (
        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 1,
            maxHeight: 144,
            overflowY: 'auto',
          }}
        >
          {options
            .filter((o) => selected.has(o.id))
            .map((o) => (
              <StatusChip
                key={o.id}
                tone="wird"
                sx={{ height: 44 }}
                label={o.label}
                aria-label={strings.admin.remove + ' ' + o.label}
                icon={<AppIcon name="close" size={16} />}
                onClick={() => toggle(o.id, false)}
              />
            ))}
        </Box>
      )}
      <AppButton
        variant="outlined"
        sx={(theme) => ({
          color: theme.custom.wirdInk,
          borderColor: theme.custom.wird,
          gap: 2,
        })}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <AppIcon name="search" size={18} />
        {search}
        <AppIcon name={open ? 'chevron-up' : 'chevron-down'} size={16} />
      </AppButton>
      {open && (
        <>
          <AppTextField
            onFocus={(event) => event.target.scrollIntoView?.({ block: 'center' })}
            autoFocus
            type="search"
            placeholder={search}
            slotProps={{ htmlInput: { 'aria-label': search } }}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Stack
            sx={{
              maxHeight: '32dvh',
              overflowY: 'auto',
              px: 2,
              '& label': { minHeight: 44 },
            }}
          >
            {matches.map((o) => (
              <AppCheckboxField
                key={o.id}
                checked={selected.has(o.id)}
                onChange={(checked) => toggle(o.id, checked)}
                label={o.label}
              />
            ))}
            {!matches.length && (
              <Typography role="status">
                {isSurah && !surahs ? strings.common.loading : strings.feedback.empty}
              </Typography>
            )}
          </Stack>
        </>
      )}
    </Stack>
  );
}
