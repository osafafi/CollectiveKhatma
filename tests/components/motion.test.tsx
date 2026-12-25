import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppThemeProvider } from '@/app/providers/AppThemeProvider';
import { CountUp, ProgressBar } from '@/components/primitives';
import { DonutChart, SegmentBar } from '@/components/charts';
import { formatPercent } from '@/components/primitives/progress';

function frames(reduced = false) {
  vi.stubGlobal('matchMedia', () => ({
    matches: reduced,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  const pending = new Map<number, FrameRequestCallback>();
  let next = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(++next, callback);
    return next;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => pending.delete(id));
  return (time: number) =>
    act(() => {
      const callbacks = [...pending.values()];
      pending.clear();
      callbacks.forEach((callback) => callback(time));
    });
}

afterEach(() => vi.unstubAllGlobals());

describe('progress motion', () => {
  it('reserves the accessible final count from frame one, then retargets from the last count', () => {
    const step = frames();
    const view = render(<CountUp value={100} />, { wrapper: AppThemeProvider });
    expect(screen.getByText('0')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('100')).not.toHaveAttribute('aria-hidden');
    step(0);
    step(250);
    expect(screen.getByText('87')).toHaveAttribute('aria-hidden', 'true');
    step(500);
    expect(screen.getByText('100')).toBeVisible();
    view.rerender(<CountUp value={110} />);
    expect(screen.getByText('100')).toHaveAttribute('aria-hidden', 'true');
    step(510);
    step(1010);
    expect(screen.getByText('110')).toBeVisible();
    expect(view.container.querySelector('[aria-hidden]')).toBeNull();
  });

  it.each(['reduced', 'unsupported'])('skips frames for %s motion', (mode) => {
    frames(true);
    if (mode === 'unsupported') vi.stubGlobal('matchMedia', undefined);
    render(<CountUp value={47} />, { wrapper: AppThemeProvider });
    expect(screen.getByText('47')).toBeVisible();
    expect(screen.queryByText('0')).toBeNull();
  });

  it('fills the ring and bars once and keeps their accessible values current', () => {
    const step = frames();
    const charts = (value: number) => (
      <>
        <DonutChart percent={value} />
        <ProgressBar value={value} label="progress" />
        <SegmentBar
          segments={[
            { value, color: 'primary', label: 'done' },
            { value: 100 - value, color: 'neutral', label: 'left' },
          ]}
        />
      </>
    );
    const view = render(charts(40), { wrapper: AppThemeProvider });
    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '40');
    expect(screen.getByRole('img')).toHaveAccessibleName(formatPercent(40));
    const layer = view.container.querySelector('div[aria-hidden] > div');
    expect(layer).toHaveStyle({ transform: 'translateX(0%) scaleX(0)' });
    step(0);
    step(250);
    expect(view.container.querySelector('svg path')).toBeInTheDocument();
    expect(layer).toHaveStyle({ transform: 'translateX(0%) scaleX(0.4)' });
    step(500);
    view.rerender(charts(60));
    expect(layer).toHaveStyle({ transform: 'translateX(0%) scaleX(0.6)' });
    expect(view.container.querySelector('[data-donut-value]')).toHaveTextContent(
      formatPercent(40),
    );
    expect(bar).toHaveAttribute('aria-valuenow', '60');
  });
});
