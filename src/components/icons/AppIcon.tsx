import { useId } from 'react';
import { styled, useTheme, type SxProps, type Theme } from '@mui/material/styles';
import { glyphs, type AppIconName } from './appIconNames';

export type AppIconTone =
  'current' | 'primary' | 'gold' | 'wird' | 'success' | 'warning' | 'danger';
type Tone = AppIconTone;

/**
 * One glyph of the app's icon set. The outline always takes the surrounding
 * text color; `tone` colors the soft interior fill and the gradient detail.
 * Decorative by default: pass `title` only when the icon stands alone as the
 * name of a control or a status.
 */
export interface AppIconProps {
  name: AppIconName;
  size?: number | 'inherit';
  tone?: Tone;
  selected?: boolean;
  title?: string;
  sx?: SxProps<Theme>;
  className?: string;
}

const Icon = styled('svg')({
  flex: 'none',
  display: 'inline-block',
  verticalAlign: 'middle',
});

function colors({ palette, custom }: Theme, tone: Tone) {
  switch (tone) {
    case 'current':
      return ['currentColor', 'currentColor'] as const;
    case 'gold':
      return [custom.gold, custom.goldInk] as const;
    case 'wird':
      return [custom.wird, custom.wirdInk] as const;
    case 'danger':
      return [palette.error.main, palette.error.main] as const;
    default:
      return [palette[tone].main, palette[tone].dark] as const;
  }
}

export function AppIcon({
  name,
  size = 24,
  tone = 'current',
  selected = false,
  title,
  sx,
  className,
}: AppIconProps) {
  const id = useId();
  const [start, end] = colors(useTheme(), tone);
  const dimension = size === 'inherit' ? '1em' : size;
  const { outline, fill, detail }: { outline: string; fill?: string; detail?: string } =
    glyphs[name];
  return (
    <Icon
      viewBox="0 0 24 24"
      width={dimension}
      height={dimension}
      className={className}
      sx={sx}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      aria-label={title}
      focusable="false"
    >
      {title && <title>{title}</title>}
      {fill && <path d={fill} fill={start} fillOpacity={selected ? 0.32 : 0.16} />}
      {detail && (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop stopColor={start} stopOpacity={tone === 'current' ? 0.55 : 1} />
              <stop
                offset="100%"
                stopColor={end}
                stopOpacity={tone === 'current' ? 0.25 : tone === 'danger' ? 0.5 : 1}
              />
            </linearGradient>
          </defs>
          <path d={detail} fill={`url(#${id})`} />
        </>
      )}
      <path
        d={outline}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Icon>
  );
}
