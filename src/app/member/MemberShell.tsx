import type { ReactNode } from 'react';
import { AppShell, type ShellTab } from '@/components/navigation';
import { memberRoutePath, type MemberRoute } from '@/app/routing/routes';
import { useMemberRoute } from '@/app/routing/hooks';
import { strings } from '@/content/strings.ar';
import { OfflineBanner } from './OfflineBanner';

/**
 * Member tab list with the established hashes and labels. The khatmas tab owns
 * the khatma landing and reader sub-routes. The free-browse mushaf sits last —
 * the far left of the RTL bar, the bottom of the desktop rail — and is tinted
 * gold, away from the khatmas tab, so a member reading their pages does not
 * land in it by accident or miss that they have.
 */
const MEMBER_TABS: ReadonlyArray<ShellTab<MemberRoute>> = [
  {
    iconName: 'khatmas',
    label: strings.nav.khatmas,
    to: { name: 'khatmas' },
    isActive: (r) =>
      r.name === 'khatmas' || r.name === 'khatma' || r.name === 'khatmaRead',
  },
  {
    iconName: 'personal',
    label: strings.nav.personal,
    to: { name: 'personal' },
    isActive: (r) => r.name === 'personal',
  },
  {
    iconName: 'settings',
    label: strings.nav.settings,
    to: { name: 'settings' },
    isActive: (r) => r.name === 'settings',
  },
  {
    iconName: 'quran',
    label: strings.nav.quran,
    to: { name: 'quran' },
    isActive: (r) => r.name === 'quran',
    tone: 'gold',
  },
];

/** Legacy content column: `max-w-xl md:max-w-2xl lg:max-w-3xl` (576/672/768). */
const MEMBER_CONTENT_MAX_WIDTH = { xs: 576, md: 672, lg: 768 };

/**
 * Responsive member shell: frames route content with the member navigation, and
 * carries the offline banner above the frame so every member route inherits it.
 */
export function MemberShell({ children }: { children: ReactNode }) {
  const route = useMemberRoute();
  return (
    <>
      <OfflineBanner />
      <AppShell
        tabs={MEMBER_TABS}
        route={route}
        toPath={memberRoutePath}
        navLabel={strings.common.appName}
        contentMaxWidth={MEMBER_CONTENT_MAX_WIDTH}
      >
        {children}
      </AppShell>
    </>
  );
}
