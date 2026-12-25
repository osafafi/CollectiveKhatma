import { useState } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { AppearanceSettingsCard } from '@/app/appearance/AppearanceSettingsCard';
import { useWriteOperation } from '@/app/operations';
import {
  AppButton,
  AppTextField,
  ReadingScaleControl,
  SurfaceCard,
} from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { personAvatar } from '@/domain/personAppearance';
import type { Person } from '@/domain/types';
import type { ReadingScale } from '@/theme/reading';
import { MemberHero } from './MemberHero';
import { useMemberIdentity } from './memberIdentityContext';
import { MemberFeedbackSection } from './MemberFeedbackSection';
import { AppUpdateCard } from './install/AppUpdateCard';
import { InstallAppCard } from './install/InstallAppCard';
import { QariSettingsCard } from './recitation/QariSettingsCard';

interface SettingsPageProps {
  readingScale: ReadingScale;
  onReadingScaleChange: (scale: ReadingScale) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  qariOpen: boolean;
  onQariOpenChange: (open: boolean) => void;
  feedbackOpen: boolean;
  onFeedbackOpenChange: (open: boolean) => void;
}

/** Member reading-scale settings with route-stable disclosure state. */
export function SettingsPage({
  readingScale,
  onReadingScaleChange,
  open,
  onOpenChange,
  qariOpen,
  onQariOpenChange,
  feedbackOpen,
  onFeedbackOpenChange,
}: SettingsPageProps) {
  const { member } = useMemberIdentity();

  return (
    <Stack spacing={4}>
      <MemberHero title={strings.nav.settings} />
      {/* Order: appearance → reading size → recitation voice → avatar → install → update → feedback. */}
      <AppearanceSettingsCard />
      <ReadingScaleControl
        readingScale={readingScale}
        onReadingScaleChange={onReadingScaleChange}
        open={open}
        onOpenChange={onOpenChange}
      />
      <QariSettingsCard open={qariOpen} onOpenChange={onQariOpenChange} />
      {member ? <AvatarEditor key={member.id} person={member} /> : null}
      <InstallAppCard />
      <AppUpdateCard />
      <MemberFeedbackSection open={feedbackOpen} onOpenChange={onFeedbackOpenChange} />
    </Stack>
  );
}

function AvatarEditor({ person }: { person: Person }) {
  const updatePerson = useWriteOperation('updatePerson');
  const [emoji, setEmoji] = useState(person.emoji ?? '');
  const normalizedEmoji = emoji.trim();
  const preview = personAvatar({
    name: person.name,
    emoji: normalizedEmoji || undefined,
  });

  const onSave = () =>
    updatePerson.execute(person.id, { emoji: normalizedEmoji || undefined });

  return (
    <SurfaceCard icon="person" title={strings.settings.avatarTitle}>
      <Stack spacing={3}>
        <Stack direction="row" spacing={3} sx={{ alignItems: 'flex-start' }}>
          <Typography
            aria-label={strings.settings.avatarPreview}
            sx={(theme) => ({
              flex: 'none',
              width: 64,
              height: 64,
              display: 'grid',
              placeItems: 'center',
              borderRadius: '50%',
              bgcolor: theme.custom.emeraldSoft,
              color: 'primary.main',
              fontFamily: 'system-ui, sans-serif',
              fontSize: '1.75rem',
              fontWeight: 800,
              lineHeight: 1,
            })}
          >
            {preview}
          </Typography>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <AppTextField
              label={strings.settings.avatarLabel}
              helperText={strings.settings.avatarHelper}
              value={emoji}
              onChange={(event) => {
                setEmoji(event.target.value);
                updatePerson.reset();
              }}
              slotProps={{ htmlInput: { maxLength: 16 } }}
            />
          </Box>
        </Stack>
        <Stack
          direction="row"
          spacing={2}
          useFlexGap
          sx={{ alignItems: 'center', flexWrap: 'wrap' }}
        >
          <AppButton onClick={() => void onSave()} disabled={updatePerson.isPending}>
            {strings.settings.saveAvatar}
          </AppButton>
          {updatePerson.state.status === 'success' ? (
            <Typography role="status" color="success.main">
              {strings.settings.avatarSaved}
            </Typography>
          ) : updatePerson.state.status === 'failure' ? (
            <Typography role="alert" color="error.main">
              {strings.settings.avatarSaveError}
            </Typography>
          ) : null}
        </Stack>
      </Stack>
    </SurfaceCard>
  );
}
