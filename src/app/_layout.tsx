import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { initStorage } from '../lib/storage';
import { colors } from '../theme';

// Segura a splash até a chave de criptografia e o MMKV estarem prontos.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    initStorage()
      .then(() => setReady(true))
      .catch((e: unknown) => setError(e instanceof Error ? e : new Error(String(e))))
      .finally(() => SplashScreen.hideAsync());
  }, []);

  // Sem o armazenamento local o app não funciona. O erro sobe para o
  // ErrorBoundary padrão do Expo Router.
  if (error) {
    throw error;
  }

  if (!ready) {
    return null;
  }

  // O guard de sessão (Stack.Protected) entra na etapa 2 do HANDOFF.md.
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.ink,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </>
  );
}
