import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { useAuth } from '../../features/auth/AuthProvider';
import { signOut } from '../../features/auth/signOut';
import { colors, spacing, typography } from '../../theme';

// Tela provisória: será substituída pela lista de OS (etapa 4 do HANDOFF.md).
export default function Home() {
  const { session } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    // Não precisa navegar: sem sessão, o guard do layout raiz mostra o login.
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: 'OS Fácil',
          headerRight: () => (
            <Button variant="text" label="Sair" onPress={handleSignOut} loading={signingOut} />
          ),
        }}
      />
      <Text style={typography.titleLg}>OS Fácil</Text>
      <Text style={typography.body}>Conectado como {session?.user.email}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
});
