import { AppIcon, type AppIconName } from '@/components/icons';
import { useEffect, useRef, useState } from 'react';
import { Stack, Typography } from '@mui/material';
import { AppearanceSettingsCard } from '@/app/appearance/AppearanceSettingsCard';
import { selectContent, useAppSelector } from '@/app/store';
import { useWriteOperation } from '@/app/operations';
import {
  AppButton,
  AppTextField,
  ReadingScaleControl,
  SurfaceCard,
} from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import type { ReadingScale } from '@/theme/reading';
import { DailyDuasEditor } from '../DailyDuasEditor';

interface AdminSettingsPageProps {
  readingScale: ReadingScale;
  onReadingScaleChange: (scale: ReadingScale) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Admin Settings `#/settings` (current UI contract): the global du3a editor plus the
 * shared reading-scale control (**P11**, reused not forked).
 *
 * The reading-scale disclosure state is lifted to `AdminRouteContent` (like the
 * member app) so it persists across route navigation; the du3a draft lives in
 * the editor and survives unrelated content snapshots via a touched guard
 * (**P3**).
 */
export function AdminSettingsPage({
  readingScale,
  onReadingScaleChange,
  open,
  onOpenChange,
}: AdminSettingsPageProps) {
  return (
    <Stack
      component="section"
      spacing={4}
      data-react-surface="admin"
      data-route="settings"
    >
      <SectionLabel icon="mushaf" text={strings.admin.readingSection} />
      <ReadingScaleControl
        readingScale={readingScale}
        onReadingScaleChange={onReadingScaleChange}
        open={open}
        onOpenChange={onOpenChange}
      />
      {/* Deliberate addition over admin mock 5i: admins get the same theme
          toggle so the admin entry is not locked to light mode. */}
      <SectionLabel icon="sun" text={strings.admin.appearanceSection} />
      <AppearanceSettingsCard />
      <SectionLabel icon="pages" text={strings.admin.contentSection} />
      <Du3aEditor />
      <DailyDuasEditor />
    </Stack>
  );
}

/**
 * The du3a2 al-khatma editor. The textarea is seeded from the live global
 * content and `save` writes it through `setDu3aText`. **P3:** once the admin
 * edits the field, incoming content snapshots must NOT overwrite the in-progress
 * text — a `touched` guard (the mirror of the member/roster draft-survival
 * pattern) freezes seeding until a successful save clears it.
 */
function Du3aEditor() {
  const content = useAppSelector(selectContent);
  const incoming = content?.du3aText ?? '';
  const save = useWriteOperation('setDu3aText');
  const [text, setText] = useState(incoming);
  const touchedRef = useRef(false);

  // Seed from live content until the admin starts editing; frozen once touched.
  useEffect(() => {
    if (!touchedRef.current) setText(incoming);
  }, [incoming]);

  const onSave = async () => {
    const settled = await save.execute(text);
    if (settled.status === 'success') touchedRef.current = false;
  };

  const status = save.state.status;

  return (
    <SurfaceCard icon="dua-hands" iconTone="gold" title={strings.admin.du3aEditorHeading}>
      <Stack spacing={2}>
        <AppTextField
          multiline
          minRows={4}
          maxRows={10}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            touchedRef.current = true;
          }}
          slotProps={{
            htmlInput: {
              className: 'quran-text',
              'aria-label': strings.admin.du3aEditorHeading,
            },
          }}
        />
        <Stack
          direction="row"
          spacing={2}
          useFlexGap
          sx={{ alignItems: 'center', flexWrap: 'wrap' }}
        >
          <AppButton
            startIcon={<AppIcon name="save" />}
            fullWidth
            onClick={() => void onSave()}
            disabled={save.isPending}
          >
            {strings.admin.save}
          </AppButton>
          {/*
            Intentional a11y delta (current UI contract): the legacy shows only the
            green `saved` note. A save failure surfaces an error-tone `alert`
            here so it is not announced as success; success keeps `role="status"`.
          */}
          {status === 'success' ? (
            <Typography role="status" color="success.main">
              {strings.admin.saved}
            </Typography>
          ) : status === 'failure' ? (
            <Typography role="alert" color="error.main">
              {strings.admin.saveError}
            </Typography>
          ) : null}
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}
function SectionLabel({ icon, text }: { icon: AppIconName; text: string }) {
  return (
    <Typography
      component="h2"
      variant="body2"
      color="text.secondary"
      sx={{ display: 'flex', alignItems: 'center', gap: 1, fontWeight: 800, px: 1 }}
    >
      <AppIcon name={icon} size={18} />
      {text}
    </Typography>
  );
}
