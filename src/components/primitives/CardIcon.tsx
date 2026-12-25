import { Box } from '@mui/material';
import { AppIcon, type AppIconName } from '@/components/icons';

export type CardIconTone = 'primary' | 'gold' | 'wird';

const SOFT = { primary: 'emeraldSoft', gold: 'goldSoft', wird: 'wirdSoft' } as const;

/**
 * The small tinted tile that leads a card's title or a settings row, so a
 * screen of cards can be told apart at a glance. Decorative: the title beside
 * it carries the name.
 */
export function CardIcon({
  name,
  tone = 'primary',
  size = 32,
}: {
  name: AppIconName;
  tone?: CardIconTone;
  size?: number;
}) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      data-card-icon={name}
      sx={(theme) => ({
        flex: 'none',
        display: 'inline-grid',
        placeItems: 'center',
        width: size,
        height: size,
        borderRadius: `${Math.round(size * 0.32)}px`,
        backgroundColor: theme.custom[SOFT[tone]],
      })}
    >
      <AppIcon name={name} size={Math.round(size * 0.58)} tone={tone} />
    </Box>
  );
}
