import { colors } from '../../../theme';
import type { Status } from '../schema';

// Cor do ponto de cada status. O texto do status sempre aparece junto.
// Cancelada usa inkMuted, não danger: cancelar não é um erro.
export const STATUS_COLORS: Record<Status, string> = {
  quote: colors.primary,
  scheduled: colors.warning,
  done: colors.success,
  canceled: colors.inkMuted,
};
