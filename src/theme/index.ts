/**
 * Tokens do design system OS Fácil.
 * Fonte: https://claude.ai/artifact/RhLJAYykS6SUqxGSBYbMMY
 * Nenhuma cor, tamanho ou espaçamento fica solto nos componentes: tudo vem daqui.
 */
import { StyleSheet } from 'react-native';

export const colors = {
  primary: '#1E4E8C',
  primaryPressed: '#163B6B',
  primarySubtle: '#E6EEF8',
  ink: '#14202E',
  inkMuted: '#556171',
  background: '#F4F6F9',
  surface: '#FFFFFF',
  border: '#DCE1E8',
  borderInput: '#8693A3',
  success: '#1E7046',
  warning: '#8A5300',
  danger: '#B3261E',
  onPrimary: '#FFFFFF',
  chartMuted: '#C9D7EB', // barras do gráfico fora do período atual
} as const;

export const spacing = {
  xs: 4, // space-1: rótulo e campo, ícone e texto
  sm: 8, // space-2: entre chips, linhas do card
  md: 12, // space-3: entre cards
  lg: 16, // space-4: margem da tela, padding do card
  xl: 24, // space-6: entre grupos e seções
} as const;

/** Altura e largura mínimas de qualquer área tocável. */
export const touchMin = 48;

export const radius = {
  sm: 8, // campos, banners
  md: 12, // botões, cards
  full: 999, // chips
} as const;

/** Medidas do gráfico de barras do Resumo. */
export const chart = {
  height: 176, // área das barras, com o valor em cima
  barMaxHeight: 140, // altura da maior barra
  barMaxWidth: 36,
  barRadius: 6, // cantos de cima da barra
  emptyBarHeight: 2, // barra de valor zero, só um traço sobre a linha de base
} as const;

/** A única sombra do app: o botão flutuante "Nova OS". */
export const fabShadow = {
  elevation: 4,
  shadowColor: colors.ink,
  shadowOpacity: 0.2,
  shadowRadius: 6,
  shadowOffset: { width: 0, height: 2 },
} as const;

export const typography = StyleSheet.create({
  titleLg: { fontSize: 24, lineHeight: 32, fontWeight: '600', color: colors.ink },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '600', color: colors.ink },
  subtitle: { fontSize: 17, lineHeight: 24, fontWeight: '600', color: colors.ink },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400', color: colors.ink },
  button: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.ink },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400', color: colors.inkMuted },
  // Só para o valor curto em cima das barras do gráfico, onde o espaço é pouco.
  // Não é texto de leitura: o leitor de tela lê os valores completos.
  chartValue: { fontSize: 11, lineHeight: 14, fontWeight: '600', color: colors.inkMuted },
});
