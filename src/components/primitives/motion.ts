import { useEffect, useRef, useState } from 'react';
import { useMediaQuery, useTheme } from '@mui/material';

export function useMotionAllowed() {
  return !useMediaQuery('(prefers-reduced-motion: reduce)', { defaultMatches: true });
}

/** Let CSS transitions see one painted empty track before the first target. */
export function useBarMotion() {
  const allowed = useMotionAllowed();
  const [entered, setEntered] = useState(!allowed);
  const { base, easing } = useTheme().custom.motion;
  useEffect(() => {
    if (!allowed || entered) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setEntered(true));
    });
    return () => cancelAnimationFrame(frame);
  }, [allowed, entered]);
  return {
    allowed,
    filled: entered || !allowed,
    transition: allowed ? `transform ${base} ${easing}` : 'none',
  };
}

/** Retarget from the displayed value if a snapshot arrives mid-flight. */
export function useAnimatedNumber(value: number) {
  const allowed = useMotionAllowed();
  const duration = parseFloat(useTheme().custom.motion.base) * 1000;
  const [shown, setShown] = useState(allowed ? 0 : value);
  const current = useRef(shown);
  if (!allowed && shown !== value) setShown(value);
  useEffect(() => {
    const from = current.current;
    if (!allowed) {
      current.current = value;
      return;
    }
    if (from === value) return;
    let start: number | undefined;
    let frame: number;
    function tick(now: number) {
      start ??= now;
      const t = Math.min(1, (now - start) / duration);
      current.current = value - (value - from) * (1 - t) ** 3;
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [allowed, duration, value]);
  return allowed ? shown : value;
}
