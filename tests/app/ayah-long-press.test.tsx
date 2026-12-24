import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useAyahLongPress } from '@/app/member/reader/insight/useAyahLongPress';

const open = vi.fn();
const tap = vi.fn();
function Page() {
  const gestures = useAyahLongPress(1, open);
  return (
    <section {...gestures} onClick={tap}>
      <span data-ayah="2:3">
        <span>marker</span>
      </span>
      <span data-basmala="2">basmala</span>
    </section>
  );
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  render(<Page />);
});
afterEach(() => {
  vi.useRealTimers();
});

it('opens once after 450 ms and consumes only the resulting click', () => {
  const target = screen.getByText('marker');
  fireEvent.pointerDown(target, { isPrimary: true, button: 0 });
  vi.advanceTimersByTime(449);
  expect(open).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(open).toHaveBeenCalledExactlyOnceWith('2:3');
  fireEvent.pointerUp(target);
  fireEvent.click(target);
  expect(tap).not.toHaveBeenCalled();
  fireEvent.click(target);
  expect(tap).toHaveBeenCalledOnce();
});

it.each(['move', 'release', 'cancel', 'scroll', 'basmala'])('ignores %s', (reason) => {
  const target = screen.getByText(reason === 'basmala' ? 'basmala' : 'marker');
  fireEvent.pointerDown(target, { isPrimary: true, button: 0, clientX: 1, clientY: 5 });
  if (reason === 'move') fireEvent.pointerMove(window, { clientX: 1, clientY: 16 });
  if (reason === 'release') fireEvent.pointerUp(window);
  if (reason === 'cancel') fireEvent.pointerCancel(target);
  if (reason === 'scroll') fireEvent.scroll(document);
  vi.advanceTimersByTime(600);
  expect(open).not.toHaveBeenCalled();
});
