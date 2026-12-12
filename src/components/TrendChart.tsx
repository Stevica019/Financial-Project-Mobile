import { useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Text } from 'react-native-paper';

import { formatMonth } from '@/lib/dates';
import { formatMoney, isNegative, toChartNumber } from '@/lib/money';
import { useAppTheme } from '@/lib/theme';
import type { TrendPoint } from '@/lib/types';

export type TrendMetric = 'income' | 'expenses' | 'net_cash_flow';

const PLOT_HEIGHT = 160;
const MAX_BAR = 24;
const GAP = 2;

/**
 * Monthly column chart for one metric. Net cash flow is signed, so its bars grow up
 * or down from a zero baseline in two opposite hues. Tapping a column shows its exact
 * value; the latest month is selected first. Floats here only size the bars, the
 * figures shown are the API's exact decimal strings.
 */
export function TrendChart({ points, metric, currency }: {
  points: TrendPoint[];
  metric: TrendMetric;
  currency: string | null;
}) {
  const theme = useAppTheme();
  const [selected, setSelected] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const signed = metric === 'net_cash_flow';

  const values = points.map((point) => toChartNumber(point[metric]));
  const maxPos = Math.max(0, ...values);
  const maxNeg = Math.max(0, ...values.map((value) => -value));
  const span = maxPos + maxNeg || 1;
  const zeroY = (PLOT_HEIGHT * maxPos) / span;
  const allZero = maxPos === 0 && maxNeg === 0;

  const selectedIndex = Math.max(0, points.findIndex((point) => point.month === selected));
  const current = points[selected ? selectedIndex : points.length - 1];
  const column = width > 0 ? width / points.length : 0;
  const barWidth = Math.max(4, Math.min(MAX_BAR, column - GAP * 3));

  const highest = points[values.indexOf(Math.max(...values))];
  const lowest = points[values.indexOf(Math.min(...values))];
  const label = (point: TrendPoint) => formatMoney(point[metric], currency, { signed });

  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  return (
    <View style={styles.container}>
      {current ? (
        <View style={styles.readout} accessibilityLiveRegion="polite">
          <Text variant="titleLarge">{label(current)}</Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
            {formatMonth(current.month)}
          </Text>
        </View>
      ) : null}

      <View style={styles.plotRow}>
        <View style={styles.plot} onLayout={onLayout}>
          <View style={[styles.baseline, { top: zeroY, backgroundColor: theme.colors.chartBaseline }]} />
          {allZero ? (
            <Text variant="bodySmall" style={[styles.emptyNote, { color: theme.colors.onSurfaceVariant }]}>
              Nothing recorded in these months.
            </Text>
          ) : null}
          <View style={styles.columns}>
            {points.map((point, index) => {
              const value = values[index];
              const height = value === 0 ? 0 : Math.max(2, (Math.abs(value) / span) * PLOT_HEIGHT);
              const negative = value < 0;
              const isSelected = point === current;
              return (
                <Pressable
                  key={point.month}
                  style={styles.column}
                  onPress={() => setSelected(point.month)}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatMonth(point.month)}: ${label(point)}`}
                  accessibilityState={{ selected: isSelected }}>
                  {height > 0 ? (
                    <View
                      style={[
                        styles.bar,
                        {
                          width: barWidth,
                          left: Math.max(0, (column - barWidth) / 2),
                          height,
                          backgroundColor: negative ? theme.colors.chartNegative : theme.colors.chartSeries,
                          opacity: isSelected ? 1 : 0.55,
                        },
                        negative
                          ? { top: zeroY, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 }
                          : { top: zeroY - height, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
                      ]}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <View style={styles.labels}>
        {points.map((point) => (
          <Text
            key={point.month}
            variant="labelSmall"
            style={[styles.monthLabel, { color: point === current ? theme.colors.onSurface : theme.colors.onSurfaceVariant }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            importantForAccessibility="no">
            {formatMonth(point.month, true).slice(0, 3)}
          </Text>
        ))}
      </View>
      {!allZero && highest && lowest ? (
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          Highest {label(highest)} in {formatMonth(highest.month, true)} · Lowest {label(lowest)} in {formatMonth(lowest.month, true)}
        </Text>
      ) : null}
      {signed && !allZero ? (
        <View style={styles.legend}>
          <LegendKey color={theme.colors.chartSeries} label="Income above expenses" />
          <LegendKey color={theme.colors.chartNegative} label="Expenses above income" />
        </View>
      ) : null}
    </View>
  );
}

/** Same months as a list, so every value is readable without tapping. */
export function TrendTable({ points, metric, currency }: { points: TrendPoint[]; metric: TrendMetric; currency: string | null }) {
  const theme = useAppTheme();
  return (
    <View>
      {[...points].reverse().map((point) => {
        const value = point[metric];
        return (
          <View key={point.month} style={[styles.tableRow, { borderBottomColor: theme.colors.outlineVariant }]}>
            <Text variant="bodyMedium">{formatMonth(point.month)}</Text>
            <Text
              variant="bodyMedium"
              style={[styles.tabular, metric === 'net_cash_flow' && isNegative(value) ? { color: theme.colors.expense } : null]}>
              {formatMoney(value, currency, { signed: metric === 'net_cash_flow' })}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function LegendKey({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.swatch, { backgroundColor: color }]} />
      <Text variant="labelSmall">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  readout: { gap: 2 },
  plotRow: { flexDirection: 'row' },
  plot: { flex: 1, height: PLOT_HEIGHT },
  baseline: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth },
  emptyNote: { position: 'absolute', top: PLOT_HEIGHT / 2 - 24, left: 0, right: 0, textAlign: 'center' },
  columns: { flexDirection: 'row', height: PLOT_HEIGHT },
  column: { flex: 1, height: PLOT_HEIGHT },
  bar: { position: 'absolute' },
  labels: { flexDirection: 'row' },
  monthLabel: { flex: 1, textAlign: 'center', fontVariant: ['tabular-nums'] },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 12, height: 12, borderRadius: 2 },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  tabular: { fontVariant: ['tabular-nums'] },
});
