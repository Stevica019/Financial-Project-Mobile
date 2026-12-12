/**
 * Shapes returned by the Laravel API. Money is always a decimal string such as "12.50"
 * (see lib/money.ts); dates are YYYY-MM-DD and months YYYY-MM.
 */

export type Money = string;
export type EntryType = 'income' | 'expense';
export type ActivityType = EntryType | 'transfer';
export type AccountType = 'cash' | 'checking' | 'savings' | 'credit' | 'digital_wallet' | 'other';
export type Frequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type GoalStatus = 'active' | 'completed' | 'cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
  currency: string | null;
  timezone: string | null;
  currency_locked: boolean;
}

export interface Settings {
  user: User;
  currencies: string[];
  timezones: string[];
  account_types: AccountType[];
  today: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Account {
  id: number;
  name: string;
  type: AccountType;
  opening_balance: Money;
  balance: Money;
  opening_date: string;
  description: string | null;
  is_active: boolean;
}

export interface Category {
  id: number;
  name: string;
  type: EntryType;
}

/** One row of a combined activity list (transactions, transfers or account history). */
export interface Activity {
  id: number;
  kind: 'transaction' | 'transfer';
  type: ActivityType;
  amount: Money;
  date: string;
  description: string | null;
  notes: string | null;
  account_id: number | null;
  account_name: string | null;
  category_id: number | null;
  category_name: string | null;
  source_account_id: number | null;
  destination_account_id: number | null;
  source_account_name: string | null;
  destination_account_name: string | null;
}

export interface Transaction {
  id: number;
  account_id: number;
  account_name: string;
  category_id: number;
  category_name: string;
  type: EntryType;
  amount: Money;
  date: string;
  description: string;
  notes: string | null;
}

export interface Transfer {
  id: number;
  source_account_id: number;
  destination_account_id: number;
  source_account_name: string;
  destination_account_name: string;
  amount: Money;
  date: string;
  description: string | null;
}

export interface PageMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface Page<T> {
  data: T[];
  meta: PageMeta;
}

export interface MonthlyTotals {
  income: Money;
  expenses: Money;
  net_cash_flow: Money;
}

export interface BudgetProgress {
  id: number;
  category_id: number;
  name: string;
  month: string;
  amount: Money;
  spent: Money;
  remaining: Money;
  percentage: number;
}

export interface RecurringRule {
  id: number;
  account_id: number;
  account_name: string;
  category_id: number;
  category_name: string;
  type: EntryType;
  amount: Money;
  description: string;
  notes: string | null;
  frequency: Frequency;
  start_date: string;
  next_execution_date: string | null;
  end_date: string | null;
  is_active: boolean;
}

export interface SavingsGoal {
  id: number;
  name: string;
  status: GoalStatus;
  target_amount: Money;
  current_amount: Money;
  remaining: Money;
  percentage: number;
  target_date: string | null;
  description: string | null;
}

export interface Dashboard {
  month: string;
  currency: string | null;
  total_balance: Money;
  monthly: MonthlyTotals;
  accounts: Pick<Account, 'id' | 'name' | 'type' | 'is_active' | 'balance'>[];
  budgets: BudgetProgress[];
  goals: SavingsGoal[];
  recent_activity: Activity[];
}

export interface TrendPoint extends MonthlyTotals {
  month: string;
}

export interface Report {
  month: string;
  previous_month: string;
  currency: string | null;
  monthly: MonthlyTotals;
  previous: MonthlyTotals;
  change: MonthlyTotals;
  spending_by_category: { category_id: number; name: string; amount: Money }[];
  trend: TrendPoint[];
}

export type CsvRow = Record<string, string>;

export interface ImportPreview {
  token: string;
  total: number;
  duplicates: number;
  already_imported: boolean;
  rows: CsvRow[];
}

export interface ImportResult {
  imported: number;
  skipped: number;
  already_imported?: boolean;
}
