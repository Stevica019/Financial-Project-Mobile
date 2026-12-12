import { StyleSheet, View } from 'react-native';
import { Button, IconButton, Text } from 'react-native-paper';

import { addMonths, formatMonth } from '@/lib/dates';

/** Steps through calendar months; offers a jump back to the current month. */
export function MonthPicker({ month, onChange, currentMonth, label }: {
  month: string;
  onChange: (month: string) => void;
  currentMonth: string;
  label?: string;
}) {
  return (
    <View style={styles.row} accessibilityLabel={label}>
      <IconButton icon="chevron-left" accessibilityLabel="Previous month" onPress={() => onChange(addMonths(month, -1))} />
      <View style={styles.center}>
        {label ? (
          <Text variant="labelSmall" style={styles.label}>
            {label}
          </Text>
        ) : null}
        <Text variant="titleMedium" accessibilityLiveRegion="polite">
          {formatMonth(month)}
        </Text>
      </View>
      <IconButton icon="chevron-right" accessibilityLabel="Next month" onPress={() => onChange(addMonths(month, 1))} />
      {month !== currentMonth ? (
        <Button compact mode="text" onPress={() => onChange(currentMonth)}>
          This month
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  center: { flex: 1, alignItems: 'center' },
  label: { opacity: 0.7, textTransform: 'uppercase' },
});
