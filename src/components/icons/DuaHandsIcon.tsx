import { SvgIcon, type SvgIconProps } from '@mui/material';

/**
 * Two raised open palms, the du'a gesture, drawn in the same outline weight as
 * the navigation icons under `public/icons/`.
 */
export function DuaHandsIcon(props: SvgIconProps) {
  return (
    <SvgIcon
      viewBox="0 0 24 24"
      {...props}
      sx={[{ fill: 'none' }, ...(Array.isArray(props.sx) ? props.sx : [props.sx])]}
    >
      <g
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d={PALM} transform={TILT} />
        <path d={PALM} transform={`translate(24 0) scale(-1 1) ${TILT}`} />
      </g>
    </SvgIcon>
  );
}

/** Each palm leans outward from the wrist, so the pair opens upward. */
const TILT = 'rotate(-9 11 20.5)';

/** One palm with its thumb turned outward; the second is its mirror image. */
const PALM =
  'M11.1 20.5V7.6c0-1.2-.9-2.1-2-2.1s-2 .9-2.1 2l-.5 4.4-1.6-2.5c-.5-.8-1.5-1-2.2-.5-.7.5-.9 1.4-.5 2.1l2 3.9c.5 1 .9 2.1 1 3.2l.2 2.4';
