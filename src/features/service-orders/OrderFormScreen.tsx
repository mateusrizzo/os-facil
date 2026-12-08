import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { DateTimeField } from '../../components/DateTimeField';
import { ScreenState } from '../../components/ScreenState';
import { TextField } from '../../components/TextField';
import { formatDateTime } from '../../lib/date';
import { colors, spacing, typography } from '../../theme';
import { STATUS_COLORS } from './components/statusColors';
import { isToReceive } from './filters';
import { EMPTY_FORM, formFromOrder, parseForm, type FormErrors, type FormValues } from './form';
import { STATUS_LABELS, STATUSES } from './schema';
import * as serviceOrders from './serviceOrders';

// Mesma tela para criar (sem id) e editar (com id).
export function OrderFormScreen({ id }: { id?: string }) {
  const order = serviceOrders.useServiceOrder(id ?? '');
  const isEditing = id !== undefined;

  if (isEditing && !order) {
    return <OrderNotFound />;
  }
  // key: se a OS mudar de id, o formulário começa do zero.
  return <OrderForm key={id ?? 'new'} id={id} initial={order ? formFromOrder(order) : EMPTY_FORM} />;
}

function OrderNotFound() {
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: 'Editar OS' }} />
      <ScreenState
        kind="error"
        title="OS não encontrada"
        message="Ela pode ter sido excluída."
        actionLabel="Voltar para a lista"
        onAction={() => router.back()}
      />
    </>
  );
}

function OrderForm({ id, initial }: { id?: string; initial: FormValues }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const order = serviceOrders.useServiceOrder(id ?? '');
  const [values, setValues] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<FormErrors>({});

  // Atualiza um campo e apaga o erro dele, porque o usuário já está corrigindo.
  function setField<K extends keyof FormValues>(field: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleSave() {
    const result = parseForm(values, order?.paid_at ?? null);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (id) {
      serviceOrders.update(id, result.input);
    } else {
      serviceOrders.create(result.input);
    }
    router.back();
  }

  function handleMarkAsPaid() {
    if (id) serviceOrders.markAsPaid(id);
  }

  function handleDelete() {
    Alert.alert('Excluir esta OS?', 'Ela sai da lista. Não dá para desfazer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          // Volta antes de excluir, para não piscar "OS não encontrada".
          router.back();
          if (id) serviceOrders.remove(id);
        },
      },
    ]);
  }

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={insets.top}
    >
      <Stack.Screen options={{ title: id ? 'Editar OS' : 'Nova OS' }} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField
          label="Cliente"
          value={values.client_name}
          onChangeText={(v) => setField('client_name', v)}
          error={errors.client_name}
          autoCapitalize="words"
          maxLength={120}
        />
        <TextField
          label="Telefone (opcional)"
          value={values.client_phone}
          onChangeText={(v) => setField('client_phone', v)}
          error={errors.client_phone}
          keyboardType="phone-pad"
          placeholder="(11) 91234-5678"
          maxLength={20}
        />
        <TextField
          label="Endereço"
          value={values.address}
          onChangeText={(v) => setField('address', v)}
          error={errors.address}
          maxLength={255}
        />
        <TextField
          label="Serviço"
          value={values.description}
          onChangeText={(v) => setField('description', v)}
          error={errors.description}
          placeholder="O que vai ser feito"
          multiline
          maxLength={2000}
        />

        <View style={styles.row}>
          <View style={styles.half}>
            <TextField
              label="Valor (R$)"
              value={values.amount}
              onChangeText={(v) => setField('amount', v)}
              error={errors.amount}
              keyboardType="decimal-pad"
              placeholder="150,00"
            />
          </View>
          <View style={styles.half}>
            <DateTimeField
              label="Agendada para"
              value={values.scheduled_at}
              onChange={(v) => setField('scheduled_at', v)}
              error={errors.scheduled_at}
            />
          </View>
        </View>

        <View style={styles.statusGroup}>
          <Text style={typography.label}>Status</Text>
          <View style={styles.chips}>
            {STATUSES.map((status) => (
              <Chip
                key={status}
                label={STATUS_LABELS[status]}
                dotColor={STATUS_COLORS[status]}
                selected={values.status === status}
                onPress={() => setField('status', status)}
              />
            ))}
          </View>
          {errors.status ? (
            <Text style={[typography.caption, styles.error]}>{errors.status}</Text>
          ) : null}
        </View>

        {order && order.status === 'done' ? (
          <View style={styles.payment}>
            {isToReceive(order) ? (
              <>
                <Text style={typography.body}>Serviço concluído, ainda não pago.</Text>
                <Button variant="text" label="Marcar como pago" onPress={handleMarkAsPaid} />
              </>
            ) : order.paid_at ? (
              <Text style={typography.body}>Pago em {formatDateTime(order.paid_at)}.</Text>
            ) : null}
          </View>
        ) : null}

        {id ? <Button variant="danger" label="Excluir OS" onPress={handleDelete} /> : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Button label="Salvar OS" onPress={handleSave} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { gap: spacing.lg, padding: spacing.lg },
  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  statusGroup: { gap: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  payment: { gap: spacing.xs, alignItems: 'flex-start' },
  error: { color: colors.danger },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
});
