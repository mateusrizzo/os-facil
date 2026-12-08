import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, touchMin, typography } from '../theme';

type Props = {
  label: string;
  selected: boolean;
  onPress: () => void;
  // Ponto colorido antes do texto (status). O texto sempre aparece: cor nunca sozinha.
  dotColor?: string;
};

// Chip selecionável, usado nos filtros da lista e no status do formulário.
export function Chip({ label, selected, onPress, dotColor }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        pressed && !selected && styles.pressed,
      ]}
    >
      {dotColor ? (
        <View
          style={[styles.dot, { backgroundColor: dotColor }, selected && styles.dotOnSelected]}
        />
      ) : null}
      <Text style={[typography.label, selected && styles.selectedLabel]}>{label}</Text>
    </Pressable>
  );
}

const DOT_SIZE = spacing.sm;

const styles = StyleSheet.create({
  chip: {
    minHeight: touchMin,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { backgroundColor: colors.primarySubtle },
  selectedLabel: { color: colors.onPrimary },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
  // Contorno branco para o ponto aparecer sobre o fundo azul do chip selecionado.
  dotOnSelected: { borderWidth: 1, borderColor: colors.onPrimary },
});
