import type { ReactNode } from 'react';
import { Box, Skeleton, Stack } from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import { useMotionAllowed } from '@/components/primitives/motion';
import { strings } from '@/content/strings.ar';

function SkeletonStatus({ children }: { children: ReactNode }) {
  const animate = useMotionAllowed();
  return (
    <Box role="status">
      <span style={visuallyHidden}>{strings.common.loading}</span>
      <Box
        aria-hidden
        sx={(theme) => ({
          position: 'relative',
          overflow: 'hidden',
          '& .MuiSkeleton-root': {
            bgcolor: theme.custom.cellRem,
            borderRadius: `${theme.custom.radii.pill}px`,
          },
          // One sweep across the group, even for a whole page of lines.
          '&::after': animate
            ? {
                content: '""',
                position: 'absolute',
                inset: 0,
                background: `linear-gradient(105deg, transparent 30%, ${theme.custom.heroShimmer}, transparent 70%)`,
                animation: `skeletonSweep calc(${theme.custom.motion.slow} * 2) ${theme.custom.motion.easingSoft} infinite`,
              }
            : undefined,
        })}
      >
        {children}
      </Box>
    </Box>
  );
}

function Block({
  width = '100%',
  height,
}: {
  width?: number | string;
  height: number | string;
}) {
  return <Skeleton variant="rounded" animation={false} width={width} height={height} />;
}

export function KhatmaSkeleton({ landing = false }: { landing?: boolean }) {
  return (
    <SkeletonStatus>
      <Stack spacing={4}>
        {landing && <Block height={124} />}
        {[0, 1].map((index) => (
          <Stack
            key={index}
            direction="row"
            spacing={3}
            sx={(theme) => ({
              alignItems: 'center',
              p: 4,
              bgcolor: 'background.paper',
              borderRadius: `${theme.custom.radii.card}px`,
            })}
          >
            {!landing && <Block width={62} height={62} />}
            <Stack spacing={3} sx={{ flex: 1 }}>
              <Block width="65%" height={20} />
              <Block width="40%" height={14} />
              <Block height={landing && index === 0 ? 52 : 8} />
            </Stack>
          </Stack>
        ))}
      </Stack>
    </SkeletonStatus>
  );
}

export function MushafPageSkeleton() {
  return (
    <SkeletonStatus>
      <Box className="quran-text">
        {Array.from({ length: 15 }, (_, index) => (
          <Box
            key={index}
            sx={{
              height: '2.5em',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Block height="0.6em" width={index === 14 ? '64%' : '100%'} />
          </Box>
        ))}
      </Box>
    </SkeletonStatus>
  );
}
