import { reading } from './glyphs/reading';
import { community } from './glyphs/community';
import { controls } from './glyphs/controls';

export const glyphs = { ...reading, ...controls, ...community };
export type AppIconName = keyof typeof glyphs;
export const APP_ICON_NAMES: readonly AppIconName[] = Object.keys(
  glyphs,
) as AppIconName[];
