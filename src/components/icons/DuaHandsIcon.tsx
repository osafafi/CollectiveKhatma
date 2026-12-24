import { SvgIcon, type SvgIconProps } from '@mui/material';

/**
 * Two open palms raised side by side, the du'a gesture, with a small spark
 * between them. Outline weight matches the navigation icons under
 * `public/icons/`.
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
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        <path d={PALM} transform={TILT} />
        <path d={PALM} transform={`translate(24 0) scale(-1 1) ${TILT}`} />
      </g>
      <path d={SPARK} fill="currentColor" />
    </SvgIcon>
  );
}

/** Each palm leans outward from the wrist, so the pair opens upward. */
const TILT = 'rotate(-10 11.2 20)';

/**
 * One palm, fingers together and the thumb turned outward; the second is its
 * mirror image. Fingers are not drawn apart: at 24px they merge into a crown.
 */
const PALM =
  'M11.2 20V6.15A2.35 2.35 0 0 0 6.5 6.15V11.4L5.3 9.2A1.25 1.25 0 0 0 3.1 10.3L5.6 15.6C6.4 17.6 8.2 19.3 11.2 20Z';

const SPARK = 'M12 2.2l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z';
