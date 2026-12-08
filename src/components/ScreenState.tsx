import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, spacing, typography } from '../theme';
import { Button } from './Button';

type Props =
  | { kind: 'loading'; message?: string }
  | {
      kind: 'empty' | 'error';
      title: string;
      message?: string;
      actionLabel?: string;
      onAction?: () => void;
    };

// Estados de tela inteira: carregando, vazio e erro.
export function ScreenState(props: Props) {
  if (props.kind === 'loading') {
    return (
      <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel="Carregando">
        <ActivityIndicator size="large" color={colors.primary} />
        {props.message ? <Text style={typography.body}>{props.message}</Text> : null}
      </View>
    );
  }

  const { title, message, actionLabel, onAction } = props;
  return (
    <View style={styles.container}>
      <Text style={[typography.title, styles.center]} accessibilityRole="header">
        {title}
      </Text>
      {message ? <Text style={[typography.body, styles.center]}>{message}</Text> : null}
      {actionLabel && onAction ? <Button label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  center: { textAlign: 'center' },
});
