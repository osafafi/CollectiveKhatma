import { toWesternDigits } from '@/content/quran/symbols';
import { useAnimatedNumber } from './motion';

export interface CountUpProps {
  value: number;
}

/** The final text reserves its own width and stays in the accessibility tree. */
export function CountUp({ value }: CountUpProps) {
  const shown = useAnimatedNumber(value);
  if (shown === value) return <>{toWesternDigits(value)}</>;
  return (
    <span
      style={{
        display: 'inline-block',
        position: 'relative',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <span style={{ opacity: 0 }}>{toWesternDigits(value)}</span>

      <span aria-hidden style={{ position: 'absolute', inset: 0 }}>
        {toWesternDigits(Math.floor(shown))}
      </span>
    </span>
  );
}
