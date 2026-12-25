import { useState } from 'react';
import { Stack, Typography } from '@mui/material';
import { AppButton, SurfaceCard } from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { APP_VERSION_TIME, refreshApp } from './appUpdate';

/** The version's day and time in the member's own clock, in Western digits. */
function versionLabel(): string {
  const built = new Date(APP_VERSION_TIME);
  if (Number.isNaN(built.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(built);
}

/**
 * Which app the member has, and a button to fetch the latest by hand. The app
 * updates on its own; this is for the phone that still shows an old one, and
 * for telling which version someone is looking at.
 */
export function AppUpdateCard() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const version = versionLabel();

  const onRefresh = async () => {
    setBusy(true);
    setProblem(null);
    const outcome = await refreshApp();
    // On success the page is already reloading: stay busy until it goes.
    if (outcome === 'reloading') return;
    setBusy(false);
    setProblem(
      outcome === 'offline'
        ? strings.settings.updateOffline
        : strings.settings.updateUnreachable,
    );
  };

  return (
    <SurfaceCard icon="refresh" title={strings.settings.updateTitle}>
      <Stack spacing={3}>
        <Typography color="text.secondary">
          {strings.settings.updateDescription}
        </Typography>
        {version ? (
          <Typography variant="body2" color="text.secondary">
            {strings.settings.updateVersion}{' '}
            <bdi dir="ltr" data-app-version="">
              {version}
            </bdi>
          </Typography>
        ) : null}
        <AppButton variant="outlined" disabled={busy} onClick={() => void onRefresh()}>
          {busy ? strings.settings.updateBusy : strings.settings.updateButton}
        </AppButton>
        {problem ? (
          <Typography role="alert" color="error.main">
            {problem}
          </Typography>
        ) : null}
      </Stack>
    </SurfaceCard>
  );
}
