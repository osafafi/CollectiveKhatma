import { describe, expect, it } from 'vitest';
import { AppIcon, APP_ICON_NAMES } from '@/components/icons';
import { glyphs } from '@/components/icons/appIconNames';
import { renderWithAppProviders as render } from '../support/reactTestHarness';

describe('AppIcon', () => {
  it('renders each drawing with an inherited outline and no embedded colors', () => {
    const { container } = render(
      <div>
        {APP_ICON_NAMES.map((name) => (
          <AppIcon key={name} name={name} />
        ))}
      </div>,
    );
    const icons = container.querySelectorAll('div > svg');
    expect(icons).toHaveLength(APP_ICON_NAMES.length);
    for (const icon of icons) {
      expect(icon).toHaveAttribute('viewBox', '0 0 24 24');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(
        icon.querySelector('path[stroke="currentColor"][fill="none"]')?.getAttribute('d'),
      ).toMatch(/^M/);
    }
    expect(JSON.stringify(glyphs)).not.toContain('#');
  });
  it('names only titled icons and respects pixel and inline sizes', () => {
    const { container, getByRole } = render(
      <>
        <AppIcon name="check" />
        <AppIcon name="warning" title="تنبيه" size={20} />
        <AppIcon name="page" size="inherit" />
      </>,
    );
    const icons = container.querySelectorAll('svg');
    expect(getByRole('img', { name: 'تنبيه' })).toBe(icons[1]);
    expect(icons[1]).not.toHaveAttribute('aria-hidden');
    for (const attr of ['width', 'height']) {
      expect(icons[0]).toHaveAttribute(attr, '24');
      expect(icons[1]).toHaveAttribute(attr, '20');
      expect(icons[2]).toHaveAttribute(attr, '1em');
    }
  });
  it('keeps gradients local and strengthens selected interiors', () => {
    const { container } = render(
      <>
        <AppIcon name="bookmark" tone="gold" />
        <AppIcon name="bookmark" tone="gold" selected />
      </>,
    );
    const ids = Array.from(
      container.querySelectorAll('linearGradient'),
      (gradient) => gradient.id,
    );
    expect(new Set(ids).size).toBe(2);
    const opacity = Array.from(container.querySelectorAll('svg'), (icon, index) => {
      expect(icon.querySelector('path[fill^="url"]')).toHaveAttribute(
        'fill',
        `url(#${ids[index]})`,
      );
      return Number(
        icon.querySelector('path[fill-opacity]')?.getAttribute('fill-opacity'),
      );
    });
    expect(opacity[1]).toBeGreaterThan(opacity[0]!);
  });
});
