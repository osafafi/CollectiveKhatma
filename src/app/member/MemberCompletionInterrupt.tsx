import { shallowEqual } from 'react-redux';
import { useState, type ReactNode } from 'react';
import { useDu3aAcknowledgement } from '@/app/persistence';
import {
  selectAssignmentsForKhatma,
  selectAssignmentsListener,
  selectContent,
  selectKhatmas,
  useAppSelector,
} from '@/app/store';
import { DEFAULT_DU3A_TEXT } from '@/content/strings.ar';
import { owesKhatmaDua } from '@/domain/khatmaDua';
import type { Khatma } from '@/domain/types';
import { KhatmaCompletionScreen } from './KhatmaCompletionScreen';
import { useMemberIdentity } from './memberIdentityContext';

interface MemberCompletionInterruptProps {
  children: ReactNode;
}

/**
 * Replace the designated reciter’s route with the first unacknowledged completion.
 * Assignment subscriptions remain mounted above this boundary, while the shell
 * (including any reader and all navigation) is torn down until acknowledgement.
 *
 * A khatma is only `active` and fully read until the next distribution closes
 * it, which can be minutes later, so a recently `completed` khatma still owes
 * its reciter the du'a (rule: `owesKhatmaDua`).
 */
export function MemberCompletionInterrupt({ children }: MemberCompletionInterruptProps) {
  const { memberId } = useMemberIdentity();
  // Judged against the moment the app was opened, so the list stays stable.
  const [now] = useState(() => Date.now());
  const completedKhatmas = useAppSelector(
    (state) =>
      selectKhatmas(state).filter((khatma) =>
        owesKhatmaDua({
          khatma,
          memberId,
          // Only a snapshot that has arrived can say that nothing is pending.
          assignments:
            selectAssignmentsListener(state, khatma.id)?.status === 'ready'
              ? selectAssignmentsForKhatma(state, khatma.id)
              : undefined,
          now,
        }),
      ),
    shallowEqual,
  );

  return (
    <PendingCompletion
      khatmas={completedKhatmas}
      index={0}
      memberId={memberId}
      fallback={children}
    />
  );
}

interface PendingCompletionProps {
  khatmas: readonly Khatma[];
  index: number;
  memberId: string;
  fallback: ReactNode;
}

function PendingCompletion({
  khatmas,
  index,
  memberId,
  fallback,
}: PendingCompletionProps) {
  const khatma = khatmas[index];
  if (!khatma) return fallback;

  return (
    <CompletionCandidate
      key={khatma.id}
      khatma={khatma}
      memberId={memberId}
      next={
        <PendingCompletion
          khatmas={khatmas}
          index={index + 1}
          memberId={memberId}
          fallback={fallback}
        />
      }
    />
  );
}

function CompletionCandidate({
  khatma,
  memberId,
  next,
}: {
  khatma: Khatma;
  memberId: string;
  next: ReactNode;
}) {
  const [acknowledged, acknowledge] = useDu3aAcknowledgement(khatma.id);
  const content = useAppSelector(selectContent);
  if (acknowledged || khatma.duaReciterId !== memberId) return next;

  return (
    <KhatmaCompletionScreen
      khatma={khatma}
      duaText={content?.du3aText ?? DEFAULT_DU3A_TEXT}
      onDone={acknowledge}
    />
  );
}
