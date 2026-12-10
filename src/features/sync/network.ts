import { observable, syncState } from '@legendapp/state';
import { useValue } from '@legendapp/state/react';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { AppState } from 'react-native';

import { getServiceOrders$ } from '../service-orders/store';

export const isOnline$ = observable(true);

export function useIsOnline(): boolean {
  return useValue(isOnline$);
}

export function isOnlineState(state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>) {
  return state.isConnected === true && state.isInternetReachable !== false;
}

function syncNow() {
  syncState(getServiceOrders$())
    .sync()
    .catch(() => {});
}

// O Legend-State não percebe sozinho que a internet voltou.
export function startSyncTriggers(): () => void {
  const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
    const online = isOnlineState(state);
    const wasOffline = !isOnline$.peek();
    isOnline$.set(online);
    if (online && wasOffline) {
      syncNow();
    }
  });

  const appStateSubscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      syncNow();
    }
  });

  return () => {
    unsubscribeNetInfo();
    appStateSubscription.remove();
  };
}
