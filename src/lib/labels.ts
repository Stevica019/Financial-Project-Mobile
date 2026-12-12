import type { AccountType, Frequency, GoalStatus } from './types';

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: 'Cash',
  checking: 'Checking',
  savings: 'Savings',
  credit: 'Credit',
  digital_wallet: 'Digital wallet',
  other: 'Other',
};

export const ACCOUNT_TYPES = Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[];

export const FREQUENCY_LABELS: Record<Frequency, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

export const GOAL_STATUS_LABELS: Record<GoalStatus, string> = {
  active: 'Active',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const CURRENCIES = ['EUR', 'RSD', 'USD', 'GBP', 'CHF', 'CAD', 'AUD'];

export function accountTypeLabel(type: string) {
  return ACCOUNT_TYPE_LABELS[type as AccountType] ?? type;
}
