import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
} from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { api, type Query } from './api';
import { currentMonthIn, todayIn } from './dates';
import type {
  Account,
  Activity,
  ActivityType,
  BudgetProgress,
  Category,
  Dashboard,
  Page,
  RecurringRule,
  Report,
  SavingsGoal,
  Settings,
  Transaction,
  Transfer,
} from './types';

/* ---------- Settings and reference data ---------- */

export function useSettings(enabled = true) {
  return useQuery({ queryKey: ['settings'], queryFn: () => api.get<Settings>('/settings'), enabled });
}

export function settingsComplete(settings?: Settings) {
  return Boolean(settings?.user.currency && settings.user.timezone);
}

/** Currency and "today" in the user's chosen timezone. */
export function useUserContext() {
  const { data } = useSettings();
  const timezone = data?.user.timezone ?? null;
  return {
    currency: data?.user.currency ?? null,
    timezone,
    today: todayIn(timezone),
    currentMonth: currentMonthIn(timezone),
    user: data?.user,
  };
}

export function useAccounts() {
  return useQuery({
    queryKey: ['accounts'],
    queryFn: async () => (await api.get<{ data: Account[] }>('/accounts')).data,
  });
}

export function useAccount(id: number | null) {
  return useQuery({
    queryKey: ['accounts', id],
    queryFn: async () => (await api.get<{ data: Account }>(`/accounts/${id}`)).data,
    enabled: id !== null,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get<{ data: Category[] }>('/categories')).data,
  });
}

/* ---------- Overview, budgets, rules, goals, reports ---------- */

export function useDashboard(month: string) {
  return useQuery({ queryKey: ['dashboard', month], queryFn: () => api.get<Dashboard>('/dashboard', { month }), placeholderData: keepPreviousData });
}

export function useBudgets(month: string) {
  return useQuery({
    queryKey: ['budgets', month],
    queryFn: async () => (await api.get<{ data: BudgetProgress[] }>('/budgets', { month })).data,
    placeholderData: keepPreviousData,
  });
}

export function useRecurringRules() {
  return useQuery({
    queryKey: ['recurring-rules'],
    queryFn: async () => (await api.get<{ data: RecurringRule[] }>('/recurring-rules')).data,
  });
}

export function useGoals() {
  return useQuery({
    queryKey: ['savings-goals'],
    queryFn: async () => (await api.get<{ data: SavingsGoal[] }>('/savings-goals')).data,
  });
}

export function useReport(month: string) {
  return useQuery({ queryKey: ['reports', month], queryFn: () => api.get<Report>('/reports', { month }), placeholderData: keepPreviousData });
}

export function useTransaction(id: number | null) {
  return useQuery({
    queryKey: ['transactions', 'item', id],
    queryFn: async () => (await api.get<{ data: Transaction }>(`/transactions/${id}`)).data,
    enabled: id !== null,
  });
}

export function useTransfer(id: number | null) {
  return useQuery({
    queryKey: ['transfers', 'item', id],
    queryFn: async () => (await api.get<{ data: Transfer }>(`/transfers/${id}`)).data,
    enabled: id !== null,
  });
}

/* ---------- Activity browsing (all activity, account history) ---------- */

/** Income, expenses and transfers together: across all accounts, or one account's history. */
export type ActivityScope = { kind: 'all' } | { kind: 'history'; accountId: number };

export type SortField = 'date' | 'amount' | 'description';

export interface ActivityFilters {
  search: string;
  account_id: number | null;
  category_id: number | null;
  type: ActivityType | null;
  date_from: string | null;
  date_to: string | null;
  amount_min: string;
  amount_max: string;
  sort: SortField;
  direction: 'asc' | 'desc';
}

export const DEFAULT_FILTERS: ActivityFilters = {
  search: '',
  account_id: null,
  category_id: null,
  type: null,
  date_from: null,
  date_to: null,
  amount_min: '',
  amount_max: '',
  sort: 'date',
  direction: 'desc',
};

export const PAGE_SIZE = 20;

export function filtersToQuery(filters: ActivityFilters): Query {
  return {
    search: filters.search.trim(),
    account_id: filters.account_id,
    category_id: filters.category_id,
    type: filters.type,
    date_from: filters.date_from,
    date_to: filters.date_to,
    amount_min: filters.amount_min.trim(),
    amount_max: filters.amount_max.trim(),
    sort: filters.sort,
    direction: filters.direction,
  };
}

export function activityPath(scope: ActivityScope) {
  return scope.kind === 'history' ? `/accounts/${scope.accountId}/history` : '/activity';
}

/** Query for the CSV export of the same scope and filters, across all pages. */
export function exportQuery(scope: ActivityScope, filters: ActivityFilters): Query {
  return {
    ...filtersToQuery(filters),
    // The server's combined list; an account history is limited to that account.
    scope: 'history',
    history_account_id: scope.kind === 'history' ? scope.accountId : undefined,
  };
}

export function useActivity(scope: ActivityScope, filters: ActivityFilters) {
  return useInfiniteQuery({
    queryKey: ['activity', scope, filters],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      api.get<Page<Activity>>(activityPath(scope), { ...filtersToQuery(filters), page: pageParam, per_page: PAGE_SIZE }),
    getNextPageParam: (last) =>
      last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined,
  });
}

/* ---------- Mutations ---------- */

/**
 * A write to the API. Balances, budgets and reports are all derived on the server,
 * so every successful change refreshes all cached data. The caller's onSuccess runs
 * first, so a screen showing a deleted record can close before anything refetches.
 */
export function useFinanceMutation<TData = unknown, TVariables = void>(
  options: UseMutationOptions<TData, Error, TVariables>,
) {
  const queryClient = useQueryClient();
  return useMutation<TData, Error, TVariables>({
    ...options,
    onSuccess: async (...args) => {
      await options.onSuccess?.(...args);
      await queryClient.invalidateQueries();
    },
  });
}

/* ---------- Screen helpers ---------- */

/** Refetches when a screen is opened again (not on its first render). */
export function useRefreshOnFocus(refetch: () => unknown) {
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      refetch();
    }, [refetch]),
  );
}

/** Pull-to-refresh state that only spins for refreshes the user started. */
export function usePullToRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };
  return { refreshing, onRefresh };
}
