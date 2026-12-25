import { AppIcon, type AppIconName } from '@/components/icons';

/**
 * Navigation icon: one glyph of the shared {@link AppIcon} set, drawn in the
 * tab's own ink. The selected tab deepens the glyph's tonal fill, so the
 * current destination reads from the icon as well as the pill behind it.
 */
interface NavIconProps {
  readonly name: AppIconName;
  /** Square edge length in px. */
  readonly size?: number;
  /** The tab is the current one. */
  readonly selected?: boolean;
}

export function NavIcon({ name, size = 24, selected = false }: NavIconProps) {
  return <AppIcon name={name} size={size} selected={selected} />;
}
