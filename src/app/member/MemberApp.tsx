import { Box } from '@mui/material';
import { useMotionAllowed } from '@/components/primitives/motion';
import { lazy, Suspense, useState } from 'react';
import { AppProviders } from '@/app/providers/AppProviders';
import { useFinishQueueReplay } from '@/app/operations';
import { useReadingScale } from '@/app/persistence';
import { MemberCompletionInterrupt } from '@/app/member/MemberCompletionInterrupt';
import { DailyDuaProvider } from './DailyDuaProvider';
import { MemberIdentityBoundary } from '@/app/member/MemberIdentityBoundary';
import { MemberShell } from '@/app/member/MemberShell';
import { useMemberRoute } from '@/app/routing/hooks';
import { KhatmaLandingPage } from './KhatmaLandingPage';
import { KhatmasListPage } from './KhatmasListPage';
import { MemberAssignmentsSubscriptions } from './MemberAssignmentsSubscriptions';
import { MemberWirdCompletionSubscriptions } from './MemberWirdCompletionSubscriptions';
import { PersonalPage } from './PersonalPage';
import { AssignedReaderPage, BrowseReaderPage } from './reader';
import { RecitationProvider } from './recitation/RecitationProvider';
import type { RecitationEnvironment } from './recitation/recitationEngine';

const SettingsPage = lazy(() =>
  import('./SettingsPage').then((module) => ({ default: module.SettingsPage })),
);

export function MemberApp() {
  return (
    <AppProviders>
      <MemberIdentityBoundary>
        <MemberExperience />
      </MemberIdentityBoundary>
    </AppProviders>
  );
}

export function MemberExperience({
  recitationEnvironment,
}: {
  /** Test seam for the recitation engine's audio and network. */
  recitationEnvironment?: RecitationEnvironment;
} = {}) {
  // Sits above the routes so a finish tap saved offline on one screen still
  // reaches Firestore when the connection returns, wherever the member is then.
  useFinishQueueReplay();

  return (
    <>
      <MemberAssignmentsSubscriptions />
      <MemberWirdCompletionSubscriptions />
      <RecitationProvider environment={recitationEnvironment}>
        <DailyDuaProvider>
          <MemberCompletionInterrupt>
            <MemberShell>
              <MemberRouteContent />
            </MemberShell>
          </MemberCompletionInterrupt>
        </DailyDuaProvider>
      </RecitationProvider>
    </>
  );
}

export function MemberRouteContent() {
  const route = useMemberRoute();
  const [readingScale, setReadingScale] = useReadingScale();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [qariOpen, setQariOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const animate = useMotionAllowed();
  // Keep the settings state above the key. Page turns keep the same screen.
  return (
    <Box
      key={route.name}
      sx={(theme) => ({
        animation: animate
          ? `screenEnter ${theme.custom.motion.base} ${theme.custom.motion.easing}`
          : 'none',
      })}
    >
      {renderScreen()}
    </Box>
  );

  function renderScreen() {
    if (route.name === 'khatmas') return <KhatmasListPage />;
    if (route.name === 'khatma') return <KhatmaLandingPage khatmaId={route.id} />;
    if (route.name === 'khatmaRead') {
      return <AssignedReaderPage khatmaId={route.id} page={route.page} />;
    }
    if (route.name === 'quran') return <BrowseReaderPage page={route.page} />;
    if (route.name === 'personal') return <PersonalPage />;
    if (route.name === 'settings') {
      return (
        <Suspense fallback={null}>
          <SettingsPage
            readingScale={readingScale}
            onReadingScaleChange={setReadingScale}
            open={settingsOpen}
            onOpenChange={setSettingsOpen}
            qariOpen={qariOpen}
            onQariOpenChange={setQariOpen}
            feedbackOpen={feedbackOpen}
            onFeedbackOpenChange={setFeedbackOpen}
          />
        </Suspense>
      );
    }

    // Every member route is migrated; fall back to the default landing route.
    return <KhatmasListPage />;
  }
}
