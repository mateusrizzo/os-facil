import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { useAuth } from '../../features/auth/AuthProvider';
import { confirmSignOut, signOut } from '../../features/auth/signOut';
import * as serviceOrders from '../../features/service-orders/serviceOrders';
import { formatCents } from '../../lib/money';
import { colors, spacing, typography } from '../../theme';

// Tela provisória para validar a store e o sync no aparelho.
// Será substituída pela lista de OS (etapa 4 do HANDOFF.md).
export default function Home() {
  const { session } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const orders = serviceOrders.useServiceOrders({ filter: 'all', query: '' });
  const pendingIds = serviceOrders.usePendingIds();

  async function handleSignOut() {
    if (!(await confirmSignOut())) return;
    setSigningOut(true);
    await signOut();
    // Não precisa navegar: sem sessão, o guard do layout raiz mostra o login.
  }

  function createTestOrder() {
    serviceOrders.create({
      client_name: `Cliente teste ${orders.length + 1}`,
      client_phone: '11912345678',
      address: 'Rua das Flores, 100',
      description: 'Troca de disjuntor',
      status: 'quote',
      scheduled_at: null,
      paid_at: null,
      total_cents: 15000,
    });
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
      <Text style={typography.body}>Conectado como {session?.user.email}</Text>
      <Text style={typography.subtitle}>
        {orders.length} OS, {pendingIds.size} não enviadas
      </Text>
      {orders.slice(0, 5).map((order) => (
        <Text key={order.id} style={typography.body}>
          {order.client_name}, {formatCents(order.total_cents)}
          {pendingIds.has(order.id) ? ' (não enviada)' : ''}
        </Text>
      ))}
      <Button label="Criar OS de teste" onPress={createTestOrder} />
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
