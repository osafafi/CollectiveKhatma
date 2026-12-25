import { Box, useTheme } from '@mui/material';
import { useAnimatedNumber } from '@/components/primitives/motion';
import { clampPercent, formatPercent } from '@/components/primitives';

export interface DonutChartProps {
  /** Completion percentage; clamped to the determinate 0–100 range. */
  percent: number;
  /** Rendered square edge in px (legacy default 112; admin metrics rows use 88). */
  size?: number;
  /** Optional short caption rendered beneath the percentage inside the ring. */
  caption?: string;
}

// Clip a rotating semicircle in each half, then use the single stroke at rest.
function DrawingArc({ percent, color }: { percent: number; color: string }) {
  if (percent <= 0) return null;
  const angle = percent * 3.6;
  return (
    <g fill={color}>
      {[0, 180].map((start) => {
        const x = start === 0 ? 48 : 0;
        return (
          <svg
            key={start}
            x={x}
            width="48"
            height="96"
            viewBox={`${x} 0 48 96`}
            overflow="hidden"
          >
            <path
              d="M48 7 A41 41 0 0 0 48 89"
              stroke={color}
              strokeWidth="10"
              fill="none"
              transform={`rotate(${Math.max(start, Math.min(start + 180, angle))} 48 48)`}
            />
          </svg>
        );
      })}
      <circle cx="48" cy="7" r="5" />
      <circle cx="48" cy="7" r="5" transform={`rotate(${angle} 48 48)`} />
    </g>
  );
}

/**
 * A donut showing one completion percentage, with the value as a hero number in
 * the middle. The single source of identity is the accompanying title, so no
 * legend is needed. Track and fill colors come from the MUI theme.
 */
export function DonutChart({ percent, size = 112, caption }: DonutChartProps) {
  const theme = useTheme();
  const clamped = clampPercent(percent);
  const label = formatPercent(clamped);
  const drawn = useAnimatedNumber(clamped);
  const drawnLabel = formatPercent(drawn);
  const digits = drawnLabel.slice(0, -1);
  const sign = drawnLabel.slice(-1);

  const stroke = 10;
  const r = 48 - stroke / 2 - 2; // viewBox is 96x96; keep the ring inside
  const circumference = 2 * Math.PI * r;

  return (
    <Box
      // A box of exactly the ring's size: an inline SVG otherwise sits on the
      // text baseline and leaves a strip under it, which pushed the number
      // below the ring's centre.
      sx={{
        position: 'relative',
        display: 'inline-grid',
        placeItems: 'center',
        flex: 'none',
        width: size,
        height: size,
        lineHeight: 0,
      }}
    >
      <svg
        viewBox="0 0 96 96"
        width={size}
        height={size}
        role="img"
        aria-label={label}
        style={{ display: 'block' }}
      >
        <circle
          cx="48"
          cy="48"
          r={r}
          fill="none"
          stroke={theme.custom.cellRem}
          strokeWidth={stroke}
        />
        {drawn !== clamped ? (
          <DrawingArc percent={drawn} color={theme.palette.primary.main} />
        ) : clamped > 0 ? (
          <circle
            cx="48"
            cy="48"
            r={r}
            fill="none"
            stroke={theme.palette.primary.main}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${(circumference * clamped) / 100} ${circumference}`}
            // Start at 12 o'clock and grow clockwise (SVG circles start at 3 o'clock).
            transform="rotate(-90 48 48)"
          />
        ) : null}
      </svg>
      <Box
        component="span"
        // The SVG's aria-label is the accessible value; hide the visual twin.
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <Box
          component="span"
          aria-hidden="true"
          // One left-to-right run, so the sign always follows the digits.
          dir="ltr"
          data-donut-value=""
          sx={{
            position: 'relative',
            color: 'primary.main',
            fontSize: `${(caption ? 1.375 : 1.125) * (digits.length > 2 ? 0.88 : 1)}rem`,
            fontWeight: 800,
            lineHeight: 1.2,
          }}
        >
          {digits}
          {/*
            The sign hangs outside the centred box: the eye centres on the
            digits, and a sign inside the box pushed them off the ring's middle.
          */}
          <Box
            component="span"
            sx={{
              position: 'absolute',
              insetInlineStart: '100%',
              top: 0,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
              marginInlineStart: '0.05em',
              fontSize: '0.56em',
              fontWeight: 700,
              lineHeight: 1.2,
              opacity: 0.8,
            }}
          >
            {sign}
          </Box>
        </Box>
        {caption ? (
          <Box
            component="span"
            sx={{ color: 'text.secondary', fontSize: '0.75rem', lineHeight: 1.3 }}
          >
            {caption}
          </Box>
        ) : null}
      </Box>
    </Box>
  );
}
