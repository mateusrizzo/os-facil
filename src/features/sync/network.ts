import { observable, syncState } from '@legendapp/state';
import { useValue } from '@legendapp/state/react';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { AppState } from 'react-native';

import { getServiceOrders$ } from '../service-orders/store';

// true enquanto o aparelho tem internet. Começa como true para não mostrar o
// aviso de "sem internet" antes da primeira leitura do NetInfo.
export const isOnline$ = observable(true);

// Para as telas, sem precisar importar nada do Legend-State.
export function useIsOnline(): boolean {
  return useValue(isOnline$);
}

// isInternetReachable pode vir null (ainda testando). Só conta como offline
// quando não há conexão ou quando o teste diz que a internet não responde.
export function isOnlineState(state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>) {
  return state.isConnected === true && state.isInternetReachable !== false;
}

// Uma falha aqui já fica registrada no syncState (error) e o retry tenta de
// novo. O catch só evita o aviso de promise rejeitada sem tratamento.
function syncNow() {
  syncState(getServiceOrders$())
    .sync()
    .catch(() => {});
}

// O Legend-State não percebe sozinho que a internet voltou. Pede um sync quando
// o aparelho volta a ficar online e quando o app volta para o primeiro plano.
// Devolve a função que desliga os ouvintes.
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
