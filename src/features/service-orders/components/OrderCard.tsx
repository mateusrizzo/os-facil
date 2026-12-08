import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDateTime } from '../../../lib/date';
import { formatCents } from '../../../lib/money';
import { colors, radius, spacing, typography } from '../../../theme';
import { isToReceive } from '../filters';
import { STATUS_LABELS, type ServiceOrder } from '../schema';
import { STATUS_COLORS } from './statusColors';

type Props = {
  order: ServiceOrder;
  pending: boolean;
  onPress: () => void;
};

// Card da lista. Tocar abre direto a edição (não há tela de detalhe).
export function OrderCard({ order, pending, onPress }: Props) {
  const statusLabel = STATUS_LABELS[order.status];
  const payment = order.status === 'done' ? (isToReceive(order) ? 'A receber' : 'Pago') : null;

  // Resumo lido pelo leitor de tela em uma frase só.
  const summary = [
    order.client_name,
    formatCents(order.total_cents),
    statusLabel,
    payment,
    order.scheduled_at ? `agendada para ${formatDateTime(order.scheduled_at)}` : null,
    pending ? 'não enviada' : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={summary}
      accessibilityHint="Abre a OS para editar"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.row}>
        <Text style={[typography.subtitle, styles.name]} numberOfLines={1}>
          {order.client_name}
        </Text>
        <Text style={typography.subtitle}>{formatCents(order.total_cents)}</Text>
      </View>

      <Text style={typography.caption} numberOfLines={1}>
        {order.address}
      </Text>

      <View style={styles.tags}>
        <View style={styles.status}>
          <View style={[styles.dot, { backgroundColor: STATUS_COLORS[order.status] }]} />
          <Text style={typography.label}>{statusLabel}</Text>
        </View>
        {payment ? (
          <Text style={[typography.label, payment === 'Pago' ? styles.paid : styles.toReceive]}>
            {payment}
          </Text>
        ) : null}
        {order.scheduled_at ? (
          <Text style={typography.caption}>{formatDateTime(order.scheduled_at)}</Text>
        ) : null}
      </View>

      {pending ? <Text style={[typography.caption, styles.pending]}>Não enviada</Text> : null}
    </Pressable>
  );
}

const DOT_SIZE = spacing.sm;

const styles = StyleSheet.create({
  card: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.primarySubtle },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  name: { flex: 1 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  status: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
  paid: { color: colors.success },
  toReceive: { color: colors.warning },
  pending: { color: colors.warning, fontWeight: '600' },
});
