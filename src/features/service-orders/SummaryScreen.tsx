import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenState } from '../../components/ScreenState';
import { formatCents, formatShortCents } from '../../lib/money';
import { chart, colors, radius, spacing, touchMin, typography } from '../../theme';
import * as serviceOrders from './serviceOrders';
import type { Period, SeriesItem } from './summary';

const PERIODS: { id: Period; label: string }[] = [
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mês' },
];

// "1 pagamento", "3 pagamentos". Serve para as outras contagens também.
function plural(count: number, singular: string, pluralText: string): string {
  return `${count} ${count === 1 ? singular : pluralText}`;
}

export function SummaryScreen() {
  const router = useRouter();
  const [period, setPeriod] = useState<Period>('month');
  const summary = serviceOrders.useSummary(period);

  if (!summary.hasOrders) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ title: 'Resumo' }} />
        <ScreenState
          kind="empty"
          title="Nenhuma OS ainda"
          message="O resumo aparece quando você registrar os primeiros serviços."
          actionLabel="Criar primeira OS"
          onAction={() => router.push('/orders/new')}
        />
      </View>
    );
  }

  // Com o período anterior zerado não há comparação: mostra a quantidade.
  const receivedCaption =
    summary.changePercent === null
      ? plural(summary.received.count, 'pagamento', 'pagamentos')
      : `${summary.changePercent > 0 ? '+' : ''}${summary.changePercent}% que ${summary.previousPeriodName}`;

  const scheduledCaption = `${plural(summary.scheduledAhead, 'agendada', 'agendadas')} ${
    period === 'month' ? 'até o fim do mês' : 'até domingo'
  }`;

  // Volta para a lista, que já estava embaixo desta tela, com o filtro aplicado.
  const openToReceive = () =>
    router.dismissTo({ pathname: '/', params: { filter: 'toReceive' } });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Resumo' }} />

      <View style={styles.segmented} accessibilityRole="radiogroup" accessibilityLabel="Período">
        {PERIODS.map((p) => {
          const selected = period === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => setPeriod(p.id)}
              accessibilityRole="radio"
              accessibilityLabel={p.label}
              accessibilityState={{ checked: selected }}
              style={[styles.segment, selected && styles.segmentSelected]}
            >
              <Text style={[typography.label, selected && styles.segmentLabelSelected]}>
                {p.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[typography.label, styles.muted]}>{summary.periodLabel}</Text>

      <View style={styles.row}>
        <View style={[styles.card, styles.half]}>
          <Text style={typography.caption}>Recebido</Text>
          <Text style={[typography.title, styles.received]} numberOfLines={1} adjustsFontSizeToFit>
            {formatCents(summary.received.cents)}
          </Text>
          <Text style={typography.caption}>{receivedCaption}</Text>
        </View>

        <View style={[styles.card, styles.half]}>
          <Text style={typography.caption}>A receber</Text>
          <Text style={[typography.title, styles.toReceive]} numberOfLines={1} adjustsFontSizeToFit>
            {formatCents(summary.toReceive.cents)}
          </Text>
          {summary.toReceive.count > 0 ? (
            <Pressable
              onPress={openToReceive}
              accessibilityRole="link"
              accessibilityLabel={`${summary.toReceive.count} OS sem pagamento`}
              accessibilityHint="Abre a lista com o filtro A receber"
              style={styles.link}
            >
              <Text style={[typography.label, styles.linkLabel]}>
                {summary.toReceive.count} OS sem pagamento
              </Text>
            </Pressable>
          ) : (
            <Text style={typography.caption}>Nada pendente</Text>
          )}
        </View>
      </View>

      <View style={[styles.card, styles.completedCard]}>
        <View style={styles.completedText}>
          <Text style={typography.caption}>OS concluídas</Text>
          <Text style={typography.title}>{summary.completed}</Text>
        </View>
        <Text style={[typography.caption, styles.alignRight]}>{scheduledCaption}</Text>
      </View>

      <View style={[styles.card, styles.chartCard]}>
        <Text style={typography.subtitle} accessibilityRole="header">
          {period === 'month' ? 'Recebido nos últimos 6 meses' : 'Recebido por dia'}
        </Text>
        <BarChart
          items={summary.series}
          title={period === 'month' ? 'Recebido por mês' : 'Recebido por dia'}
        />
      </View>
    </ScrollView>
  );
}

// Gráfico de barras feito com Views. A altura de cada barra é proporcional ao
// maior valor da série. O período atual fica em primary.
function BarChart({ items, title }: { items: SeriesItem[]; title: string }) {
  const max = Math.max(...items.map((item) => item.cents));

  // O leitor de tela lê o gráfico inteiro de uma vez, com os valores completos.
  // "accessible" agrupa tudo num elemento só, em vez de ler barra por barra.
  const accessibilityLabel = `${title}: ${items
    .map((item) => `${item.fullLabel} ${formatCents(item.cents)}`)
    .join(', ')}`;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <View style={styles.bars}>
        {items.map((item) => {
          // Sem nenhum pagamento na série, max é 0: todas as barras ficam vazias.
          const height =
            item.cents === 0 ? chart.emptyBarHeight : Math.round((item.cents / max) * chart.barMaxHeight);
          return (
            <View key={item.label} style={styles.barColumn}>
              <Text style={[typography.chartValue, item.current && styles.currentText]} numberOfLines={1}>
                {item.cents === 0 ? '' : formatShortCents(item.cents)}
              </Text>
              <View
                style={[styles.bar, { height }, item.current ? styles.barCurrent : styles.barMuted]}
              />
            </View>
          );
        })}
      </View>
      <View style={styles.labels}>
        {items.map((item) => (
          <Text
            key={item.label}
            style={[typography.caption, styles.barLabel, item.current && styles.currentLabel]}
          >
            {item.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
  muted: { color: colors.inkMuted },

  segmented: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  segment: {
    flex: 1,
    minHeight: touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.sm,
  },
  segmentSelected: { backgroundColor: colors.primary },
  segmentLabelSelected: { color: colors.onPrimary },

  row: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  card: {
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  received: { color: colors.success },
  toReceive: { color: colors.warning },
  link: { minHeight: touchMin, justifyContent: 'center' },
  linkLabel: { color: colors.primary },

  completedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  completedText: { gap: spacing.xs },
  alignRight: { flexShrink: 1, textAlign: 'right' },

  chartCard: { gap: spacing.lg },
  bars: {
    height: chart.height,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  barColumn: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xs },
  bar: {
    width: '100%',
    maxWidth: chart.barMaxWidth,
    borderTopLeftRadius: chart.barRadius,
    borderTopRightRadius: chart.barRadius,
  },
  barCurrent: { backgroundColor: colors.primary },
  barMuted: { backgroundColor: colors.chartMuted },
  currentText: { color: colors.ink },
  labels: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  barLabel: { flex: 1, textAlign: 'center' },
  currentLabel: { color: colors.ink, fontWeight: '600' },
});
