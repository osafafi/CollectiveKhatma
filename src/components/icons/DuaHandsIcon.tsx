import { SvgIcon, type SvgIconProps } from '@mui/material';

/**
 * Two cupped hands held open under a four-pointed spark: the du'a gesture.
 * Outline only, drawn in the current text color at the weight of the rounded
 * icons beside it.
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
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {SHAPES.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </SvgIcon>
  );
}

/** The outer edge of each hand, the two inner palms, then the spark. */
const SHAPES = [
  'M12 21C6.2 21 2 17.5 2 12V7.5C2 5.3 4.4 5.1 5 7.1L6.3 12',
  'M12 21C17.8 21 22 17.5 22 12V7.5C22 5.3 19.6 5.1 19 7.1L17.7 12',
  'M8.4 16 6 13.5C4.9 12.2 6.4 10.7 7.8 11.6L10 13C11.4 14 12 15.4 12 17.2V21M15.6 16 18 13.5C19.1 12.2 17.6 10.7 16.2 11.6L14 13C12.6 14 12 15.4 12 17.2',
  'M12 2Q12.5 5 15.4 5.5 12.5 6 12 9 11.5 6 8.6 5.5 11.5 5 12 2Z',
];
