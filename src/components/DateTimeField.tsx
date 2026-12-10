import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDateTime } from '../lib/date';
import { colors, radius, spacing, touchMin, typography } from '../theme';
import { Button } from './Button';

type Props = {
  label: string;
  // Data em ISO, ou null quando não há data.
  value: string | null;
  onChange: (value: string | null) => void;
  error?: string;
};

// No Android, o seletor nativo escolhe data e hora em dois passos.
function openAndroidPicker(current: Date, onPick: (date: Date) => void) {
  DateTimePickerAndroid.open({
    mode: 'date',
    value: current,
    onValueChange: (_event, date) => {
      DateTimePickerAndroid.open({
        mode: 'time',
        value: date,
        is24Hour: true,
        onValueChange: (_e, dateTime) => onPick(dateTime),
      });
    },
  });
}

// Campo de data e hora com opção de limpar ("Sem data").
export function DateTimeField({ label, value, onChange, error }: Props) {
  const current = value ? new Date(value) : new Date();

  return (
    <View style={styles.container}>
      <Text style={typography.label}>{label}</Text>
      {/* No iOS, o seletor compacto sempre exibe uma data. Sem valor, mostra o
          botão "Escolher" para não parecer que já existe um agendamento. */}
      {Platform.OS === 'ios' && value ? (
        <DateTimePicker
          mode="datetime"
          display="compact"
          value={current}
          locale="pt-BR"
          accessibilityLabel={label}
          onValueChange={(_event, date) => onChange(date.toISOString())}
        />
      ) : (
        <Pressable
          onPress={() =>
            Platform.OS === 'ios'
              ? // O primeiro toque preenche com agora; daí em diante o seletor nativo aparece.
                onChange(current.toISOString())
              : openAndroidPicker(current, (date) => onChange(date.toISOString()))
          }
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ? formatDateTime(value) : 'sem data'}`}
          accessibilityHint={Platform.OS === 'ios' ? 'Preenche com a data de agora' : 'Abre o calendário'}
          style={[styles.input, error ? styles.inputError : null]}
        >
          <Text style={[typography.body, !value && styles.placeholder]}>
            {value ? formatDateTime(value) : 'Escolher'}
          </Text>
        </Pressable>
      )}
      {value ? <Button variant="text" label="Sem data" onPress={() => onChange(null)} /> : null}
      {error ? <Text style={[typography.caption, styles.error]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs, alignItems: 'stretch' },
  input: {
    minHeight: touchMin,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderInput,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
  },
  inputError: { borderColor: colors.danger },
  placeholder: { color: colors.inkMuted },
  error: { color: colors.danger },
});
