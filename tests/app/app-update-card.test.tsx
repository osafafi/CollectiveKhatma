import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppUpdateCard } from '@/app/member/install/AppUpdateCard';
import { refreshApp, type AppRefreshOutcome } from '@/app/member/install/appUpdate';
import { strings } from '@/content/strings.ar';
import { renderWithAppProviders } from '../support/reactTestHarness';

vi.mock('@/app/member/install/appUpdate', () => ({
  APP_VERSION_TIME: '2026-12-25T08:30:00.000Z',
  refreshApp: vi.fn(),
}));

const refresh = vi.mocked(refreshApp);

beforeEach(() => {
  refresh.mockReset();
});

describe('the app update card in Settings', () => {
  it('says which app the member has, in Western digits', () => {
    renderWithAppProviders(<AppUpdateCard />);
    expect(
      screen.getByRole('heading', { name: strings.settings.updateTitle }),
    ).toBeTruthy();
    const version = document.querySelector('[data-app-version]')?.textContent ?? '';
    expect(version).toMatch(/^\d{2}\/12\/2026, \d{2}:\d{2}$/);
  });

  it('stays busy while the app reloads with the latest version', async () => {
    refresh.mockResolvedValue('reloading');
    const { user } = renderWithAppProviders(<AppUpdateCard />);
    await user.click(screen.getByRole('button', { name: strings.settings.updateButton }));
    expect(refresh).toHaveBeenCalledOnce();
    const busy = await screen.findByRole('button', { name: strings.settings.updateBusy });
    expect(busy).toHaveProperty('disabled', true);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each<[AppRefreshOutcome, string]>([
    ['offline', strings.settings.updateOffline],
    ['unreachable', strings.settings.updateUnreachable],
  ])(
    'explains a refresh that could not start (%s) and lets it be tried again',
    async (outcome, message) => {
      refresh.mockResolvedValue(outcome);
      const { user } = renderWithAppProviders(<AppUpdateCard />);
      await user.click(
        screen.getByRole('button', { name: strings.settings.updateButton }),
      );
      expect((await screen.findByRole('alert')).textContent).toBe(message);
      expect(
        screen.getByRole('button', { name: strings.settings.updateButton }),
      ).toHaveProperty('disabled', false);
    },
  );
});
