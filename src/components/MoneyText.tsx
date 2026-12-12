import type { ComponentProps } from 'react';
import { Text } from 'react-native-paper';

import { formatMoney, isNegative, isZero } from '@/lib/money';
import { useAppTheme } from '@/lib/theme';

type Tone = 'plain' | 'signed' | 'income' | 'expense' | 'transfer';

/**
 * Displays a decimal-string amount. "signed" colours negatives as expenses and
 * positives as income (for net cash flow and changes).
 */
export function MoneyText({ amount, currency, tone = 'plain', showPlus, tabular = true, style, ...rest }: Omit<ComponentProps<typeof Text>, 'children'> & {
  amount: string | null | undefined;
  currency?: string | null;
  tone?: Tone;
  showPlus?: boolean;
  /** Equal-width digits for values that line up in lists; off for large standalone figures. */
  tabular?: boolean;
}) {
  const theme = useAppTheme();
  const value = amount ?? '0';
  let color: string | undefined;
  if (tone === 'income') color = theme.colors.income;
  else if (tone === 'expense') color = theme.colors.expense;
  else if (tone === 'transfer') color = theme.colors.transfer;
  else if (tone === 'signed' && !isZero(value)) color = isNegative(value) ? theme.colors.expense : theme.colors.income;
  else if (tone === 'plain' && isNegative(value)) color = theme.colors.expense;

  return (
    <Text {...rest} style={[tabular ? { fontVariant: ['tabular-nums'] } : null, color ? { color } : null, style]}>
      {formatMoney(value, currency, { signed: showPlus })}
    </Text>
  );
}
