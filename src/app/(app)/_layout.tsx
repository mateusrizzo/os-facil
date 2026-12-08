import { Stack } from 'expo-router';

import { colors } from '../../theme';

// Área logada. Só é montada quando há sessão (guard no layout raiz).
export default function AppLayout() {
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
