import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radius, spacing, touchMin } from '../../../theme';

// Botão de ícone do cabeçalho da lista que abre o Resumo. O ícone (três
// barras de um gráfico) é feito com Views, sem biblioteca de ícones.
export function SummaryButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Resumo"
      accessibilityHint="Abre os ganhos e as OS da semana ou do mês"
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <View style={[styles.bar, { height: spacing.sm }]} />
        <View style={[styles.bar, { height: spacing.lg }]} />
        <View style={[styles.bar, { height: spacing.md }]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touchMin,
    height: touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
  },
  pressed: { backgroundColor: colors.primarySubtle },
  icon: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs / 2 },
  bar: { width: spacing.xs, borderRadius: spacing.xs / 2, backgroundColor: colors.ink },
});
