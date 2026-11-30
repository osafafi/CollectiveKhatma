import type { ReactNode } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '@mui/material/styles';
import { afterEach, describe, expect, it } from 'vitest';
import { AppThemeProvider } from '@/app/providers/AppThemeProvider';
import { AppHashRouter } from '@/app/routing/AppHashRouter';
import { MemberShell } from '@/app/member/MemberShell';
import { AdminShell } from '@/app/admin/AdminShell';
import { HeroHeader } from '@/components/navigation';
import {
  appNavLayout,
  appShellContentSx,
  appShellFrameSx,
} from '@/components/navigation/layoutContracts';
import { strings } from '@/content/strings.ar';
import { createKhatmaTheme } from '@/theme/muiTheme';
import { TOKENS } from '@/theme/tokens';
import { renderWithAppProviders } from '../support/reactTestHarness';

/** Mirror the hash-routing tests: drive HashRouter via the real location hash. */
function setHash(hash: string): void {
  window.history.replaceState(null, '', `/${hash}`);
}

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

/** Render a shell in isolation under the real MUI RTL theme + hash router. */
function renderShell(shell: (content: ReactNode) => ReactNode, hash = '') {
  if (hash) setHash(hash);
  return render(
    <AppThemeProvider>
      <AppHashRouter>
        {shell(<div data-testid="content">route content</div>)}
      </AppHashRouter>
    </AppThemeProvider>,
  );
}

const renderMember = (hash = '') =>
  renderShell((content) => <MemberShell>{content}</MemberShell>, hash);
const renderAdmin = (hash = '') =>
  renderWithAppProviders(
    <AdminShell>
      <div data-testid="content">route content</div>
    </AdminShell>,
    { route: hash },
  );

describe('Member shell navigation', () => {
  it('frames route content in the single main landmark', () => {
    renderMember();
    const main = screen.getByRole('main');
    expect(within(main).getByTestId('content')).toBeInTheDocument();
  });

  it('renders the four member tabs with Arabic labels and hash links', () => {
    renderMember();
    const nav = screen.getByRole('navigation', { name: strings.common.appName });
    expect(within(nav).getAllByRole('link')).toHaveLength(4);

    const hrefs: Array<[string, string]> = [
      [strings.nav.khatmas, '#/khatmas'],
      [strings.nav.quran, '#/quran'],
      [strings.nav.personal, '#/personal'],
      [strings.nav.settings, '#/settings'],
    ];
    for (const [label, href] of hrefs) {
      expect(within(nav).getByRole('link', { name: label })).toHaveAttribute(
        'href',
        href,
      );
    }
  });

  it('hosts every tab icon as an aria-hidden mask span (override-aware since )', () => {
    const { container } = renderMember();
    const icons = container.querySelectorAll('nav .icon-mask');
    expect(icons).toHaveLength(4);
    icons.forEach((node) => expect(node).toHaveAttribute('aria-hidden', 'true'));
  });

  it('marks only the active tab with aria-current on the default route', () => {
    renderMember();
    const nav = screen.getByRole('navigation', { name: strings.common.appName });
    expect(within(nav).getByRole('link', { name: strings.nav.khatmas })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      within(nav).getByRole('link', { name: strings.nav.quran }),
    ).not.toHaveAttribute('aria-current');
  });

  it('backs every tab icon with the redesign pill span (icon inside a sized span)', () => {
    renderMember();
    const nav = screen.getByRole('navigation', { name: strings.common.appName });
    for (const link of within(nav).getAllByRole('link')) {
      const pill = link.querySelector('span > .icon-mask')?.parentElement;
      expect(pill).not.toBeNull();
    }
  });

  it('follows the logical RTL navigation order by keyboard', async () => {
    const user = userEvent.setup();
    renderMember();
    const nav = screen.getByRole('navigation', { name: strings.common.appName });

    // The free-browse mushaf comes last: the far left of the RTL bar.
    for (const label of [
      strings.nav.khatmas,
      strings.nav.personal,
      strings.nav.settings,
      strings.nav.quran,
    ]) {
      await user.tab();
      expect(within(nav).getByRole('link', { name: label })).toHaveFocus();
    }
  });

  it('tints the mushaf tab gold whether idle or active, ringing it when active', () => {
    const idle = renderMember();
    const idleLink = within(
      screen.getByRole('navigation', { name: strings.common.appName }),
    ).getByRole('link', { name: strings.nav.quran });
    const idlePill = idleLink.querySelector('span > .icon-mask')!.parentElement!;
    expect(idleLink).toHaveStyle({ color: TOKENS.light.goldInk });
    expect(idlePill).toHaveStyle({ backgroundColor: TOKENS.light.goldSoft });
    expect(idlePill).toHaveStyle({ boxShadow: 'none' });
    idle.unmount();

    renderMember('#/quran');
    const activeLink = within(
      screen.getByRole('navigation', { name: strings.common.appName }),
    ).getByRole('link', { name: strings.nav.quran });
    expect(activeLink).toHaveAttribute('aria-current', 'page');
    const activePill = activeLink.querySelector('span > .icon-mask')!.parentElement!;
    expect(activePill).toHaveStyle({
      boxShadow: `inset 0 0 0 2px ${TOKENS.light.gold}`,
    });
  });

  it('keeps the khatmas tab active across its nested khatma and reader routes', () => {
    renderMember('#/khatma/k1/read');
    const nav = screen.getByRole('navigation', { name: strings.common.appName });
    expect(within(nav).getByRole('link', { name: strings.nav.khatmas })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      within(nav).getByRole('link', { name: strings.nav.settings }),
    ).not.toHaveAttribute('aria-current');
  });
});

describe('HeroHeader', () => {
  it.each(['light', 'dark'] as const)('uses blue Wird chrome in %s mode', (mode) => {
    const { container } = render(
      <ThemeProvider theme={createKhatmaTheme(mode)}>
        <HeroHeader tone="wird" title="Daily Wird" />
      </ThemeProvider>,
    );
    const hero = container.firstElementChild!;
    expect(hero).toHaveStyle({
      background: TOKENS[mode].wirdHeroGrad,
      color: TOKENS[mode].heroInk,
    });
    expect(hero.children[0]).toHaveStyle({ backgroundImage: TOKENS[mode].wirdHeroGlow });
    expect(hero.children[1]).toHaveStyle({
      backgroundImage: `linear-gradient(180deg, transparent, ${TOKENS[mode].wirdHeroShimmer}, transparent)`,
    });
  });

  it('renders eyebrow, title, avatar chip, action slot, and extra rows as pure props', () => {
    render(
      <AppThemeProvider>
        <HeroHeader
          eyebrow="السلام عليكم ورحمة الله"
          title="أم محمد"
          avatar="أم"
          action={<button>إجراء</button>}
        >
          <input aria-label="بحث" />
        </HeroHeader>
      </AppThemeProvider>,
    );

    expect(screen.getByText('السلام عليكم ورحمة الله')).toBeInTheDocument();
    expect(screen.getByText('أم محمد')).toBeInTheDocument();
    // The avatar chip is decorative; identity is carried by the title text.
    expect(screen.getByText('أم')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button', { name: 'إجراء' })).toBeInTheDocument();
    expect(screen.getByLabelText('بحث')).toBeInTheDocument();
  });

  it('stays a plain div title by default and becomes the page h1 only on request', () => {
    const { rerender } = render(
      <AppThemeProvider>
        <HeroHeader title="نظرة عامة" />
      </AppThemeProvider>,
    );
    expect(screen.queryByRole('heading', { name: 'نظرة عامة' })).toBeNull();

    rerender(
      <AppThemeProvider>
        <HeroHeader title="نظرة عامة" titleComponent="h1" />
      </AppThemeProvider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'نظرة عامة' })).toBeVisible();
  });
});

describe('Responsive shell contracts', () => {
  it('pins the mobile tab bar to the dynamic viewport and reserves the RTL desktop rail', () => {
    expect(appShellFrameSx.paddingInlineStart).toEqual({ lg: '96px' });
    expect(appShellContentSx).toMatchObject({
      width: '100%',
      pb: { xs: 28, lg: 8 },
    });
    expect(appNavLayout).toEqual({
      mobile: {
        insetInline: 0,
        top: '100dvh',
        transform: 'translateY(-100%)',
        borderTopWidth: '1px',
        maxListWidth: 576,
        flexDirection: 'row',
        minTargetHeight: '3.5rem',
        barBlockSize: '4.5rem',
      },
      desktop: {
        insetInlineStart: 0,
        top: 0,
        height: '100%',
        railWidth: 96,
        flexDirection: 'column',
      },
    });
  });
});

describe('Admin shell navigation', () => {
  it('renders the four admin tabs with Arabic labels, hash links, and active state', () => {
    renderAdmin('#/roster');
    const nav = screen.getByRole('navigation', { name: strings.admin.heading });
    expect(within(nav).getAllByRole('link')).toHaveLength(4);

    const hrefs: Array<[string, string]> = [
      [strings.admin.navHome, '#/home'],
      [strings.admin.navRoster, '#/roster'],
      [strings.admin.navKhatmas, '#/khatmas'],
      [strings.admin.navSettings, '#/settings'],
    ];
    for (const [label, href] of hrefs) {
      expect(within(nav).getByRole('link', { name: label })).toHaveAttribute(
        'href',
        href,
      );
    }

    expect(
      within(nav).getByRole('link', { name: strings.admin.navRoster }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('keeps the khatmas tab active on the khatma detail route', () => {
    renderAdmin('#/khatmas/k9');
    const nav = screen.getByRole('navigation', { name: strings.admin.heading });
    expect(
      within(nav).getByRole('link', { name: strings.admin.navKhatmas }),
    ).toHaveAttribute('aria-current', 'page');
  });
});
