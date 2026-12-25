import { useState } from 'react';
import { Box, ButtonBase, CircularProgress, Stack, Typography } from '@mui/material';
import { AppIcon } from '@/components/icons';
import { HeroHeader } from '@/components/navigation';
import { mergeSx } from '@/components/primitives/mergeSx';
import {
  AppTextField,
  NoticeBanner,
  SurfaceCard,
  appearSx,
} from '@/components/primitives';
import { strings } from '@/content/strings.ar';
import { personAvatar } from '@/domain/personAppearance';
import { selectRoster, selectRosterListener, useAppSelector } from '@/app/store';
import { useOnlineStatus } from './useOnlineStatus';

/** From this many members on, the gate offers a search box. */
const SEARCH_FROM = 9;

interface MemberIdentityGateProps {
  onSelectMember: (memberId: string) => void;
}

/** Member entry gate backed by the provider-owned live roster subscription. */
export function MemberIdentityGate({ onSelectMember }: MemberIdentityGateProps) {
  const roster = useAppSelector(selectRoster);
  const listener = useAppSelector(selectRosterListener);
  const online = useOnlineStatus();

  return (
    <Box component="main" sx={{ mx: 'auto', width: '100%', maxWidth: 576, p: 4 }}>
      <Stack spacing={5}>
        <HeroHeader
          eyebrow={strings.member.greeting}
          title={strings.member.title}
          titleComponent="h1"
          titleSx={{ fontSize: '2.125rem', lineHeight: 1.5 }}
        >
          <Typography sx={{ opacity: 0.85 }}>{strings.member.tagline}</Typography>
        </HeroHeader>

        <SurfaceCard title={strings.member.choosePrompt} appear={0}>
          <RosterGateState
            roster={roster}
            status={listener.status}
            online={online}
            onSelectMember={onSelectMember}
          />
        </SurfaceCard>
      </Stack>
    </Box>
  );
}

interface RosterGateStateProps {
  roster: ReturnType<typeof selectRoster>;
  status: ReturnType<typeof selectRosterListener>['status'];
  online: boolean;
  onSelectMember: (memberId: string) => void;
}

function RosterGateState({
  roster,
  status,
  online,
  onSelectMember,
}: RosterGateStateProps) {
  // The gate sits outside the shell, so it carries its own offline word. No
  // roster while offline means nothing is cached on this device — the one case
  // Firestore's persistence cannot rescue. It is keyed on the empty roster
  // rather than on listener status because an empty cache arrives as a *ready*
  // empty snapshot, which would otherwise read to a member as "this group has
  // no members yet" — a guess dressed as an answer.
  if (!online && roster.length === 0) {
    return (
      <NoticeBanner tone="warning" role="status">
        {strings.member.offlineNoData}
      </NoticeBanner>
    );
  }

  if (status === 'error') {
    return (
      <NoticeBanner tone="danger" role="alert">
        {strings.member.connectionError}
      </NoticeBanner>
    );
  }

  if (status !== 'ready') {
    return (
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }} role="status">
        <CircularProgress size={24} aria-hidden="true" />
        <Typography color="text.secondary">{strings.member.connecting}</Typography>
      </Stack>
    );
  }

  if (roster.length === 0) {
    return (
      <Typography color="text.secondary" role="status">
        {strings.member.emptyRoster}
      </Typography>
    );
  }

  return <RosterChoices roster={roster} onSelectMember={onSelectMember} />;
}

/** The members as one tappable list: avatar, name, and the way in. */
function RosterChoices({
  roster,
  onSelectMember,
}: Pick<RosterGateStateProps, 'roster' | 'onSelectMember'>) {
  const [query, setQuery] = useState('');
  const needle = query.trim().toLocaleLowerCase();
  const shown = needle
    ? roster.filter((person) => person.name.toLocaleLowerCase().includes(needle))
    : roster;

  return (
    <Stack spacing={2}>
      {roster.length >= SEARCH_FROM ? (
        <AppTextField
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={strings.member.findYourName}
          slotProps={{ htmlInput: { 'aria-label': strings.member.findYourName } }}
        />
      ) : null}
      {shown.length === 0 ? (
        <Typography color="text.secondary" role="status">
          {strings.member.nameNotFound}
        </Typography>
      ) : null}
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {shown.map((person, index) => (
          <Box
            component="li"
            key={person.id}
            sx={mergeSx(
              { '& + li': { borderBlockStart: '1px solid', borderColor: 'divider' } },
              appearSx(Math.min(index, 8) + 1),
            )}
          >
            <ButtonBase
              onClick={() => onSelectMember(person.id)}
              sx={(theme) => ({
                width: '100%',
                minHeight: 64,
                gap: 3,
                px: 1,
                justifyContent: 'flex-start',
                textAlign: 'start',
                borderRadius: `${theme.custom.radii.cardSm}px`,
                transition: `background-color ${theme.custom.motion.quick} ${theme.custom.motion.easing}`,
                '&:hover, &:focus-visible': { bgcolor: theme.custom.surfaceSunken },
                '&:active': { bgcolor: theme.custom.emeraldSoft },
              })}
            >
              <Box
                aria-hidden="true"
                sx={(theme) => ({
                  flex: 'none',
                  width: 44,
                  height: 44,
                  display: 'grid',
                  placeItems: 'center',
                  borderRadius: '50%',
                  bgcolor: theme.custom.emeraldSoft,
                  color: 'primary.main',
                  fontWeight: 800,
                  fontSize: '1.125rem',
                })}
              >
                {personAvatar(person)}
              </Box>
              <Typography
                component="span"
                sx={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: '1.0625rem' }}
              >
                {person.name}
              </Typography>
              <AppIcon name="chevron-left" size={20} sx={{ color: 'text.secondary' }} />
            </ButtonBase>
          </Box>
        ))}
      </Box>
    </Stack>
  );
}
