import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { startSyncTriggers } from '../../features/sync/network';
import { colors } from '../../theme';

// Área logada. Só é montada quando há sessão (guard no layout raiz).
export default function AppLayout() {
  // Sincroniza quando a internet volta e quando o app volta para a frente.
  useEffect(() => startSyncTriggers(), []);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.ink,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
