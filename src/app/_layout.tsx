import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { AuthProvider, useAuth } from '../features/auth/AuthProvider';
import { initStorage } from '../lib/storage';
import { supabase } from '../lib/supabase';
import { colors } from '../theme';

// Segura a splash até o armazenamento local e a sessão estarem prontos.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    initStorage()
      .then(async ({ dataWasReset }) => {
        // A chave não abriu os dados locais: descarta a sessão e volta ao login.
        if (dataWasReset) {
          await supabase.auth.signOut({ scope: 'local' });
        }
        setReady(true);
      })
      .catch((e: unknown) => {
        SplashScreen.hideAsync();
        setError(e instanceof Error ? e : new Error(String(e)));
      });
  }, []);

  // Sem o armazenamento local o app não funciona. O erro sobe para o
  // ErrorBoundary padrão do Expo Router.
  if (error) {
    throw error;
  }

  if (!ready) {
    return null;
  }

  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </AuthProvider>
  );
}

// Guard de sessão: com sessão, só a área logada; sem sessão, só o login.
function RootNavigator() {
  const { session, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      SplashScreen.hideAsync();
    }
  }, [loading]);

  if (loading) {
    return null;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={session !== null}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={session === null}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  );
}
