import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { Chip } from '../../components/Chip';
import { ScreenState } from '../../components/ScreenState';
import { TextField } from '../../components/TextField';
import { colors, fabShadow, radius, spacing, touchMin, typography } from '../../theme';
import { confirmSignOut, signOut } from '../auth/signOut';
import { useIsOnline } from '../sync/network';
import { SyncBanner } from '../sync/SyncBanner';
import { OrderCard } from './components/OrderCard';
import { SummaryButton } from './components/SummaryButton';
import { FILTER_LABELS, type Filter } from './filters';
import * as serviceOrders from './serviceOrders';

const FILTERS = Object.keys(FILTER_LABELS) as Filter[];

export function OrderListScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  // Filtro na rota, e não num useState, para o Resumo abrir a lista já filtrada.
  const params = useLocalSearchParams<{ filter?: string }>();
  const filter: Filter =
    params.filter !== undefined && params.filter in FILTER_LABELS ? (params.filter as Filter) : 'all';
  const setFilter = (f: Filter) => router.setParams({ filter: f });

  const chipsRef = useRef<ScrollViewInstance>(null);
  const chipPositions = useRef<Partial<Record<Filter, number>>>({});
  function scrollToChip(f: Filter) {
    const x = chipPositions.current[f];
    if (x !== undefined) {
      chipsRef.current?.scrollTo({ x: Math.max(0, x - spacing.lg), animated: true });
    }
  }
  useEffect(() => scrollToChip(filter), [filter]);

  const orders = serviceOrders.useServiceOrders({ filter, query });
  const allOrders = serviceOrders.useServiceOrders({ filter: 'all', query: '' });
  const pendingIds = serviceOrders.usePendingIds();
  const isFirstLoad = serviceOrders.useIsFirstLoad();
  const isLocalLoaded = serviceOrders.useIsLocalLoaded();
  const syncError = serviceOrders.useSyncError();
  const online = useIsOnline();

  const hasAnyOrder = allOrders.length > 0;

  async function handleRefresh() {
    setRefreshing(true);
    await serviceOrders.refresh();
    setRefreshing(false);
  }

  async function handleSignOut() {
    if (!(await confirmSignOut())) return;
    setSigningOut(true);
    await signOut();
  }

  const openNew = () => router.push('/orders/new');

  // Offline, o primeiro sync não termina: basta ter lido as OS do aparelho.
  const waitingServer = isFirstLoad && !(!online && isLocalLoaded);

  function renderNoOrders() {
    if (waitingServer && !syncError) {
      return <ScreenState kind="loading" message="Carregando suas OS..." />;
    }
    if (waitingServer && syncError) {
      return (
        <ScreenState
          kind="error"
          title="Algo deu errado"
          message="Não foi possível carregar suas OS. Confira a internet e tente de novo."
          actionLabel="Tentar de novo"
          onAction={handleRefresh}
        />
      );
    }
    return (
      <ScreenState
        kind="empty"
        title="Nenhuma OS ainda"
        message="Registre o primeiro serviço. Funciona mesmo sem internet."
        actionLabel="Criar primeira OS"
        onAction={openNew}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: 'Ordens de serviço',
          headerRight: () => (
            <View style={styles.headerActions}>
              <SummaryButton onPress={() => router.push('/summary')} />
              <Button variant="text" label="Sair" onPress={handleSignOut} loading={signingOut} />
            </View>
          ),
        }}
      />

      <View style={styles.top}>
        <SyncBanner pendingCount={pendingIds.size} hasSyncError={syncError !== undefined} />
        {hasAnyOrder ? (
          <TextField
            label="Buscar"
            value={query}
            onChangeText={setQuery}
            placeholder="Nome, telefone ou endereço"
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        ) : null}
      </View>

      {hasAnyOrder ? (
        <>
          <ScrollView
            ref={chipsRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
            style={styles.filtersScroll}
          >
            {FILTERS.map((f) => (
              <View
                key={f}
                onLayout={(event) => {
                  chipPositions.current[f] = event.nativeEvent.layout.x;
                  if (f === filter) scrollToChip(f);
                }}
              >
                <Chip label={FILTER_LABELS[f]} selected={filter === f} onPress={() => setFilter(f)} />
              </View>
            ))}
          </ScrollView>

          <FlatList
            data={orders}
            keyExtractor={(order) => order.id}
            renderItem={({ item }) => (
              <OrderCard
                order={item}
                pending={pendingIds.has(item.id)}
                onPress={() => router.push({ pathname: '/orders/[id]', params: { id: item.id } })}
              />
            )}
            contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + FAB_SPACE }]}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[colors.primary]}
              />
            }
            ListEmptyComponent={
              <ScreenState
                kind="empty"
                title="Nenhuma OS encontrada"
                message="Tente outro filtro ou outra busca."
              />
            }
          />

          <Pressable
            onPress={openNew}
            accessibilityRole="button"
            accessibilityLabel="Nova OS"
            style={({ pressed }) => [
              styles.fab,
              { bottom: insets.bottom + spacing.lg },
              pressed && styles.fabPressed,
            ]}
          >
            <Text style={[typography.button, styles.fabLabel]}>+ Nova OS</Text>
          </Pressable>
        </>
      ) : (
        renderNoOrders()
      )}
    </View>
  );
}

const FAB_SPACE = touchMin + spacing.xl * 2;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  top: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingTop: spacing.lg },
  filtersScroll: { flexGrow: 0 },
  filters: { gap: spacing.sm, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  list: { gap: spacing.md, paddingHorizontal: spacing.lg, flexGrow: 1 },
  fab: {
    position: 'absolute',
    right: spacing.lg,
    minHeight: touchMin,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    ...fabShadow,
  },
  fabPressed: { backgroundColor: colors.primaryPressed },
  fabLabel: { color: colors.onPrimary },
});
