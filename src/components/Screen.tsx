import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type ScrollViewProps } from 'react-native';
import { Card, Text } from 'react-native-paper';

import { useAppTheme } from '@/lib/theme';

/** Scrollable screen body with optional pull-to-refresh. */
export function Screen({ children, refreshing, onRefresh, contentStyle, ...rest }: ScrollViewProps & {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  contentStyle?: ScrollViewProps['contentContainerStyle'];
}) {
  const theme = useAppTheme();
  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.background }}
      contentContainerStyle={[styles.content, contentStyle]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} colors={[theme.colors.primary]} tintColor={theme.colors.primary} />
        ) : undefined
      }
      {...rest}>
      {children}
    </ScrollView>
  );
}

/** A titled card used to group content on a screen. */
export function Section({ title, right, children, footer }: {
  title?: string;
  right?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <Card mode="contained" style={styles.card}>
      {title || right ? (
        <View style={styles.header}>
          {title ? (
            <Text variant="titleMedium" accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
          ) : null}
          {right}
        </View>
      ) : null}
      <View style={styles.body}>{children}</View>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 16, paddingBottom: 96 },
  card: { borderRadius: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 14, gap: 8 },
  title: { flexShrink: 1 },
  body: { paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  footer: { paddingHorizontal: 8, paddingBottom: 8, flexDirection: 'row', justifyContent: 'flex-end' },
});
