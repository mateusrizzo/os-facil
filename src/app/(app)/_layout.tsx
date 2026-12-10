import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { startSyncTriggers } from '../../features/sync/network';
import { colors } from '../../theme';

export default function AppLayout() {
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
