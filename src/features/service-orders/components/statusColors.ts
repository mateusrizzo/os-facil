import { colors } from '../../../theme';
import type { Status } from '../schema';

export const STATUS_COLORS: Record<Status, string> = {
  quote: colors.primary,
  scheduled: colors.warning,
  done: colors.success,
  canceled: colors.inkMuted,
};
