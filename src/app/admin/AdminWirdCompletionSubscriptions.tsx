import { shallowEqual } from 'react-redux';
import {
  selectKhatmas,
  useAppSelector,
  useWirdCompletionsSubscription,
} from '@/app/store';
import { useAdminRoute } from '@/app/routing/hooks';
import { isWird } from '@/domain/wird';

/** Retain active logs, the open detail, and all Wird history for roster grades. */
export function AdminWirdCompletionSubscriptions() {
  const route = useAdminRoute();
  const openId = route.name === 'khatma' ? route.id : null;
  const ids = useAppSelector((state) => {
    const wirds = selectKhatmas(state).filter(isWird);
    return wirds
      .filter(
        (wird) =>
          route.name === 'roster' || wird.status === 'active' || wird.id === openId,
      )
      .map((wird) => wird.id);
  }, shallowEqual);
  return ids.map((id) => <WirdSubscription key={id} id={id} />);
}

function WirdSubscription({ id }: { id: string }) {
  useWirdCompletionsSubscription(id);
  return null;
}
