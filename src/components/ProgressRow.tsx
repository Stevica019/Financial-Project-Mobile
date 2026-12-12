import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ProgressBar, Text, TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/lib/theme';

/**
 * Title, progress bar and caption for budgets and goals. The bar is capped at full
 * width, while the percentage label shows the real value (it may exceed 100%).
 */
export function ProgressRow({ title, percentage, caption, right, over = false, onPress, accessibilityLabel }: {
  title: string;
  percentage: number;
  caption?: ReactNode;
  right?: ReactNode;
  over?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
}) {
  const theme = useAppTheme();
  const progress = Math.max(0, Math.min(1, percentage / 100));
  const content = (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="bodyLarge" style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        <Text variant="labelLarge" style={{ color: over ? theme.colors.error : theme.colors.onSurfaceVariant }}>
          {percentage.toFixed(1).replace(/\.0$/, '')}%
        </Text>
      </View>
      <ProgressBar
        progress={progress}
        color={over ? theme.colors.error : theme.colors.primary}
        style={[styles.bar, { backgroundColor: theme.colors.chartTrack }]}
      />
      {caption || right ? (
        <View style={styles.footer}>
          <View style={styles.title}>{typeof caption === 'string' ? <Text variant="bodySmall">{caption}</Text> : caption}</View>
          {right}
        </View>
      ) : null}
    </View>
  );
  if (!onPress) return content;
  return (
    <TouchableRipple onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={styles.ripple} borderless>
      {content}
    </TouchableRipple>
  );
}

const styles = StyleSheet.create({
  ripple: { borderRadius: 8 },
  container: { gap: 6, paddingVertical: 4 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1 },
  bar: { height: 8, borderRadius: 4 },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
