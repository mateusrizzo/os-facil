import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { colors, radius, spacing, touchMin, typography } from '../theme';

type Props = {
  label: string;
  onPress: () => void;
  // primary: a ação principal da tela (uma só). text: ações secundárias.
  // danger: ação destrutiva secundária, como excluir.
  variant?: 'primary' | 'text' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  accessibilityHint,
}: Props) {
  const isPrimary = variant === 'primary';
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        isPrimary && styles.primary,
        isPrimary && pressed && styles.primaryPressed,
        !isPrimary && pressed && styles.textPressed,
        inactive && styles.inactive,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.onPrimary : colors.primary} />
      ) : (
        <Text
          style={[
            typography.button,
            isPrimary ? styles.primaryLabel : variant === 'danger' ? styles.dangerLabel : styles.textLabel,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touchMin,
    minWidth: touchMin,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.primary },
  primaryPressed: { backgroundColor: colors.primaryPressed },
  textPressed: { backgroundColor: colors.primarySubtle },
  inactive: { opacity: 0.6 },
  primaryLabel: { color: colors.onPrimary },
  textLabel: { color: colors.primary },
  dangerLabel: { color: colors.danger },
});
