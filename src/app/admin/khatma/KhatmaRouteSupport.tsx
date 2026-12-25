import { AppIcon } from '@/components/icons';
import { Link, Stack, Typography } from '@mui/material';
import { adminHash } from '@/app/routing/routes';
import { SurfaceCard } from '@/components/primitives';
import { strings } from '@/content/strings.ar';

export function KhatmaBackLink() {
  return (
    <Link
      href={adminHash.khatmas()}
      aria-label={`${strings.common.back} ${strings.admin.navKhatmas}`}
      underline="always"
      variant="body2"
      color="text.secondary"
      sx={{
        minHeight: 44,
        alignSelf: 'start',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1,
      }}
    >
      <AppIcon name="chevron-right" size={20} />
      {strings.admin.navKhatmas}
    </Link>
  );
}

export function MissingKhatmaState({ hasSeries }: { hasSeries: boolean }) {
  return (
    <Stack component="section" spacing={4} data-react-surface="admin" data-route="khatma">
      <KhatmaBackLink />
      <SurfaceCard>
        <Typography color="text.secondary">
          {hasSeries ? strings.admin.noActive : strings.common.loading}
        </Typography>
      </SurfaceCard>
    </Stack>
  );
}

export function DetailLayout({
  route,
  children,
}: {
  route: 'khatma' | 'wird';
  children: React.ReactNode;
}) {
  return (
    <Stack
      component="section"
      spacing={4}
      data-react-surface="admin"
      data-route={route}
      sx={{
        fontVariantNumeric: 'tabular-nums',
        '& .MuiInputBase-root': { minHeight: 44 },
      }}
    >
      <KhatmaBackLink />
      {children}
    </Stack>
  );
}
