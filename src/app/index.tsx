import { Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../theme';

// Tela provisória: será substituída pela lista de OS (etapa 4 do HANDOFF.md).
export default function Home() {
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'OS Fácil' }} />
      <Text style={typography.titleLg}>OS Fácil</Text>
      <Text style={typography.body}>Projeto criado. Siga o HANDOFF.md.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
});
