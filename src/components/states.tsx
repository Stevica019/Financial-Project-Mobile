import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Icon, Text } from 'react-native-paper';

import { errorMessage } from '@/lib/api';
import { useAppTheme } from '@/lib/theme';

type IconName = ComponentProps<typeof Icon>['source'];

/** How long a wait looks normal before the app explains it. */
export const SLOW_WAIT_MS = 8_000;

/** True once `active` has stayed true for `delayMs`; false again as soon as it ends. */
export function useIsSlow(active: boolean, delayMs = SLOW_WAIT_MS): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => setSlow(true), delayMs);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [active, delayMs]);
  return active && slow;
}

/** Explains a long wait: the hosted server sleeps when unused and takes about a minute to wake. */
export function WakingServerNote({ active }: { active: boolean }) {
  const theme = useAppTheme();
  if (!useIsSlow(active)) return null;
  return (
    <Text
      variant="bodySmall"
      style={[styles.caption, { color: theme.colors.onSurfaceVariant }]}
      accessibilityLiveRegion="polite">
      Still working… If the server was asleep, waking it can take up to a minute.
    </Text>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.center} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" accessibilityLabel={label} />
      <Text variant="bodyMedium" style={styles.caption}>
        {label}
      </Text>
      <WakingServerNote active />
    </View>
  );
}

export function ErrorState({ error, onRetry, title = "Couldn't load this" }: {
  error: unknown;
  onRetry?: () => void;
  title?: string;
}) {
  const theme = useAppTheme();
  return (
    <View style={styles.center} accessibilityRole="alert">
      <Icon source="alert-circle-outline" size={40} color={theme.colors.error} />
      <Text variant="titleMedium" style={styles.title}>
        {title}
      </Text>
      <Text variant="bodyMedium" style={[styles.caption, { color: theme.colors.onSurfaceVariant }]}>
        {errorMessage(error)}
      </Text>
      {onRetry ? (
        <Button mode="contained-tonal" icon="refresh" onPress={onRetry} style={styles.action}>
          Try again
        </Button>
      ) : null}
    </View>
  );
}

export function EmptyState({ icon = 'inbox-outline', title, message, action }: {
  icon?: IconName;
  title: string;
  message?: string;
  action?: ReactNode;
}) {
  const theme = useAppTheme();
  return (
    <View style={styles.center}>
      <Icon source={icon} size={40} color={theme.colors.onSurfaceVariant} />
      <Text variant="titleMedium" style={styles.title}>
        {title}
      </Text>
      {message ? (
        <Text variant="bodyMedium" style={[styles.caption, { color: theme.colors.onSurfaceVariant }]}>
          {message}
        </Text>
      ) : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

/** A message box shown inside a screen or form, e.g. a refused request. */
export function MessageBox({ children, tone = 'error', icon }: {
  children: ReactNode;
  tone?: 'error' | 'info' | 'warning' | 'success';
  icon?: IconName;
}) {
  const theme = useAppTheme();
  const palette = {
    error: { bg: theme.colors.errorContainer, fg: theme.colors.onErrorContainer, icon: 'alert-circle-outline' },
    info: { bg: theme.colors.secondaryContainer, fg: theme.colors.onSecondaryContainer, icon: 'information-outline' },
    warning: { bg: theme.colors.secondaryContainer, fg: theme.colors.warning, icon: 'alert-outline' },
    success: { bg: theme.colors.secondaryContainer, fg: theme.colors.success, icon: 'check-circle-outline' },
  }[tone];
  return (
    <View
      style={[styles.box, { backgroundColor: palette.bg }]}
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion="polite">
      <Icon source={icon ?? palette.icon} size={20} color={palette.fg} />
      <Text variant="bodyMedium" style={[styles.boxText, { color: palette.fg }]}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  title: { textAlign: 'center', marginTop: 4 },
  caption: { textAlign: 'center' },
  action: { marginTop: 12 },
  box: { flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, alignItems: 'flex-start' },
  boxText: { flex: 1 },
});
