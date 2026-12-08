import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, radius, spacing, touchMin, typography } from '../theme';

type Props = Omit<TextInputProps, 'style'> & {
  label: string;
  // Mensagem abaixo do campo, dizendo como corrigir.
  error?: string;
};

export function TextField({ label, error, ...inputProps }: Props) {
  return (
    <View style={styles.container}>
      <Text style={typography.label}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        accessibilityHint={error}
        placeholderTextColor={colors.inkMuted}
        style={[typography.body, styles.input, error ? styles.inputError : null]}
      />
      {error ? <Text style={[typography.caption, styles.error]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  input: {
    minHeight: touchMin,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  inputError: { borderColor: colors.danger },
  error: { color: colors.danger },
});
