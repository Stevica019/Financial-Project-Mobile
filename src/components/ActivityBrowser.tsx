import { router } from 'expo-router';
import { useState, type ReactElement } from 'react';
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Badge, Button, Divider, IconButton, Modal, Portal, Searchbar, SegmentedButtons, Text } from 'react-native-paper';

import { csvFilename, exportCsv } from '@/lib/csv';
import { formatDate } from '@/lib/dates';
import { amountError, compareAmounts } from '@/lib/money';
import {
  DEFAULT_FILTERS,
  exportQuery,
  useAccounts,
  useActivity,
  useCategories,
  usePullToRefresh,
  useRefreshOnFocus,
  useUserContext,
  type ActivityFilters,
  type ActivityScope,
  type SortField,
} from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';
import type { Activity, ActivityType } from '@/lib/types';

import { ActivityRow } from './ActivityRow';
import { AmountField, DateField, SelectField } from './fields';
import { EmptyState, ErrorState, LoadingState, MessageBox } from './states';
import { useToast } from './Toast';

const SORT_LABELS: Record<SortField, string> = { date: 'Date', amount: 'Amount', description: 'Description' };

function activeFilterCount(filters: ActivityFilters) {
  return [
    filters.account_id,
    filters.category_id,
    filters.type,
    filters.date_from,
    filters.date_to,
    filters.amount_min || null,
    filters.amount_max || null,
  ].filter((value) => value !== null).length;
}

/**
 * Searchable, filterable, sortable list of activity with server-side paging (the next
 * page loads at the end of the list) and CSV export of everything that matches.
 */
export function ActivityBrowser({ scope, header, exportLabel }: {
  scope: ActivityScope;
  /** Content above the search bar, such as account details. */
  header?: ReactElement;
  exportLabel: string;
}) {
  const theme = useAppTheme();
  const toast = useToast();
  const { currency, today } = useUserContext();
  const [filters, setFilters] = useState<ActivityFilters>(DEFAULT_FILTERS);
  const [searchText, setSearchText] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const query = useActivity(scope, filters);
  useRefreshOnFocus(query.refetch);
  const pull = usePullToRefresh(query.refetch);
  const items = query.data?.pages.flatMap((page) => page.data) ?? [];
  const total = query.data?.pages[0]?.meta.total ?? 0;
  const filterCount = activeFilterCount(filters);
  const accountId = scope.kind === 'history' ? scope.accountId : undefined;

  const applySearch = (text: string) => setFilters((current) => ({ ...current, search: text }));

  const resetAll = () => {
    setSearchText('');
    setFilters(DEFAULT_FILTERS);
  };

  const runExport = async () => {
    setExporting(true);
    try {
      await exportCsv(exportQuery(scope, filters), csvFilename(exportLabel, today));
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  const openItem = (item: Activity) => {
    if (item.kind === 'transfer') router.push({ pathname: '/transfer-form', params: { id: String(item.id) } });
    else router.push({ pathname: '/transaction-form', params: { id: String(item.id) } });
  };

  const listHeader = (
    <View style={styles.header}>
      {header}
      <Searchbar
        placeholder={scope.kind === 'transfers' ? 'Search descriptions' : 'Search descriptions and notes'}
        value={searchText}
        onChangeText={setSearchText}
        onSubmitEditing={() => applySearch(searchText)}
        onClearIconPress={() => {
          setSearchText('');
          applySearch('');
        }}
        returnKeyType="search"
        accessibilityHint="Press search on the keyboard to apply"
      />
      <View style={styles.toolbar}>
        <View>
          <Button mode="contained-tonal" icon="filter-variant" onPress={() => setSheetOpen(true)} compact>
            Filter & sort
          </Button>
          {filterCount > 0 ? (
            <Badge style={styles.badge} accessibilityLabel={`${filterCount} filters active`}>
              {filterCount}
            </Badge>
          ) : null}
        </View>
        <Text variant="bodySmall" style={[styles.summary, { color: theme.colors.onSurfaceVariant }]} numberOfLines={2}>
          {query.data ? `${total} ${total === 1 ? 'result' : 'results'} · ` : ''}
          {SORT_LABELS[filters.sort]} {filters.direction === 'desc' ? '↓' : '↑'}
        </Text>
        {filterCount > 0 || filters.search ? (
          <Button compact onPress={resetAll}>
            Reset
          </Button>
        ) : null}
        <IconButton
          icon="file-export-outline"
          accessibilityLabel="Export these results as CSV"
          onPress={runExport}
          disabled={exporting || !query.data}
          loading={exporting}
        />
      </View>
    </View>
  );

  let empty: ReactElement | undefined;
  if (query.isPending) empty = <LoadingState />;
  else if (query.isError && !query.data) {
    empty = (
      <View>
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
        {filterCount > 0 || filters.search ? (
          <Button onPress={resetAll} style={styles.center}>
            Reset filters
          </Button>
        ) : null}
      </View>
    );
  } else if (filterCount > 0 || filters.search) {
    empty = <EmptyState icon="filter-remove-outline" title="Nothing matches" message="Try other filters or reset them." />;
  } else {
    empty = (
      <EmptyState
        icon="receipt-text-outline"
        title={scope.kind === 'transfers' ? 'No transfers yet' : 'No activity yet'}
        message={scope.kind === 'transfers' ? 'Move money between your accounts with the + button.' : 'Record income or an expense with the + button.'}
      />
    );
  }

  return (
    <>
      <FlatList
        style={{ backgroundColor: theme.colors.background }}
        contentContainerStyle={styles.list}
        data={items}
        keyExtractor={(item) => `${item.kind}-${item.id}`}
        renderItem={({ item }) => (
          <ActivityRow item={item} currency={currency} accountId={accountId} onPress={() => openItem(item)} />
        )}
        ItemSeparatorComponent={() => <Divider style={styles.divider} />}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={empty}
        ListFooterComponent={
          query.isFetchingNextPage ? (
            <ActivityIndicator style={styles.footer} accessibilityLabel="Loading more" />
          ) : query.isFetchNextPageError ? (
            <View style={styles.footer}>
              <MessageBox>Couldn't load more results.</MessageBox>
              <Button onPress={() => query.fetchNextPage()}>Try again</Button>
            </View>
          ) : items.length > 0 && !query.hasNextPage ? (
            <Text variant="bodySmall" style={[styles.footer, styles.end, { color: theme.colors.onSurfaceVariant }]}>
              Showing all {total}
            </Text>
          ) : undefined
        }
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage && !query.isFetchNextPageError) query.fetchNextPage();
        }}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={pull.refreshing} onRefresh={pull.onRefresh} colors={[theme.colors.primary]} tintColor={theme.colors.primary} />}
        keyboardShouldPersistTaps="handled"
      />
      {sheetOpen ? (
        <FilterSheet
          scope={scope}
          filters={filters}
          today={today}
          onDismiss={() => setSheetOpen(false)}
          onApply={(next) => {
            setFilters({ ...next, search: searchText });
            setSheetOpen(false);
          }}
          onReset={() => {
            resetAll();
            setSheetOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

function FilterSheet({ scope, filters, today, onDismiss, onApply, onReset }: {
  scope: ActivityScope;
  filters: ActivityFilters;
  today: string;
  onDismiss: () => void;
  onApply: (filters: ActivityFilters) => void;
  onReset: () => void;
}) {
  const theme = useAppTheme();
  const accounts = useAccounts();
  const categories = useCategories();
  // Mounted only while open, so each opening starts from the applied filters.
  const [draft, setDraft] = useState(filters);
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  const set = <K extends keyof ActivityFilters>(key: K, value: ActivityFilters[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  const typeOptions: { value: string; label: string }[] =
    scope.kind === 'history'
      ? [{ value: 'all', label: 'All' }, { value: 'income', label: 'Income' }, { value: 'expense', label: 'Expense' }, { value: 'transfer', label: 'Transfer' }]
      : [{ value: 'all', label: 'All' }, { value: 'income', label: 'Income' }, { value: 'expense', label: 'Expense' }];

  const categoryOptions = (categories.data ?? [])
    .filter((category) => !draft.type || draft.type === 'transfer' || category.type === draft.type)
    .map((category) => ({ value: category.id, label: category.name, description: category.type === 'income' ? 'Income' : 'Expense' }));

  const apply = () => {
    const next: Record<string, string | null> = {
      amount_min: draft.amount_min ? amountError(draft.amount_min, { allowZero: true }) : null,
      amount_max: draft.amount_max ? amountError(draft.amount_max, { allowZero: true }) : null,
      date_to: draft.date_from && draft.date_to && draft.date_to < draft.date_from ? 'End date must be on or after the start date.' : null,
    };
    if (!next.amount_min && !next.amount_max && draft.amount_min && draft.amount_max && compareAmounts(draft.amount_min, draft.amount_max) > 0) {
      next.amount_max = 'Maximum amount must be at least the minimum.';
    }
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;
    // A category filter only selects entries, so drop it if the type no longer matches.
    const category = categories.data?.find((item) => item.id === draft.category_id);
    const categoryId = category && (!draft.type || draft.type === category.type) ? draft.category_id : null;
    onApply({ ...draft, category_id: draft.type === 'transfer' ? null : categoryId });
  };

  return (
    <Portal>
      <Modal visible onDismiss={onDismiss} contentContainerStyle={[styles.sheet, { backgroundColor: theme.colors.surface }]}>
        <ScrollView contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
          <Text variant="titleLarge" accessibilityRole="header">
            Filter & sort
          </Text>
          {scope.kind !== 'transfers' ? (
            <>
              <Text variant="labelLarge">Type</Text>
              <SegmentedButtons
                value={draft.type ?? 'all'}
                onValueChange={(value) => set('type', value === 'all' ? null : (value as ActivityType))}
                buttons={typeOptions}
              />
            </>
          ) : null}
          {scope.kind !== 'history' ? (
            <SelectField
              label="Account"
              value={draft.account_id}
              options={(accounts.data ?? []).map((account) => ({
                value: account.id,
                label: account.name,
                description: account.is_active ? undefined : 'Archived',
              }))}
              onChange={(value) => set('account_id', value)}
              clearLabel="All accounts"
              helper={scope.kind === 'transfers' ? 'Matches transfers from or to this account.' : undefined}
            />
          ) : null}
          {scope.kind !== 'transfers' && draft.type !== 'transfer' ? (
            <SelectField
              label="Category"
              value={draft.category_id}
              options={categoryOptions}
              onChange={(value) => set('category_id', value)}
              clearLabel="All categories"
              searchable={categoryOptions.length > 10}
            />
          ) : null}
          <View style={styles.pair}>
            <View style={styles.flex}>
              <DateField label="From" value={draft.date_from} onChange={(value) => set('date_from', value)} maximumDate={today} clearable />
            </View>
            <View style={styles.flex}>
              <DateField label="To" value={draft.date_to} onChange={(value) => set('date_to', value)} maximumDate={today} clearable error={errors.date_to} />
            </View>
          </View>
          <View style={styles.pair}>
            <View style={styles.flex}>
              <AmountField label="Min amount" value={draft.amount_min} onChangeText={(value) => set('amount_min', value)} error={errors.amount_min} />
            </View>
            <View style={styles.flex}>
              <AmountField label="Max amount" value={draft.amount_max} onChangeText={(value) => set('amount_max', value)} error={errors.amount_max} />
            </View>
          </View>
          <Text variant="labelLarge">Sort by</Text>
          <SegmentedButtons
            value={draft.sort}
            onValueChange={(value) => set('sort', value as SortField)}
            buttons={[
              { value: 'date', label: 'Date' },
              { value: 'amount', label: 'Amount' },
              { value: 'description', label: 'Text' },
            ]}
          />
          <SegmentedButtons
            value={draft.direction}
            onValueChange={(value) => set('direction', value as 'asc' | 'desc')}
            buttons={[
              { value: 'desc', label: 'Descending', icon: 'sort-descending' },
              { value: 'asc', label: 'Ascending', icon: 'sort-ascending' },
            ]}
          />
          {draft.date_from || draft.date_to ? (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Dates are inclusive{draft.date_from ? ` from ${formatDate(draft.date_from)}` : ''}
              {draft.date_to ? ` to ${formatDate(draft.date_to)}` : ''}.
            </Text>
          ) : null}
          <View style={styles.actions}>
            <Button onPress={onReset}>Reset</Button>
            <Button onPress={onDismiss}>Cancel</Button>
            <Button mode="contained" onPress={apply}>
              Apply
            </Button>
          </View>
        </ScrollView>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: 96, flexGrow: 1 },
  header: { padding: 16, gap: 12 },
  toolbar: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { position: 'absolute', top: -4, right: -4 },
  summary: { flex: 1 },
  divider: { marginLeft: 64 },
  footer: { padding: 16, gap: 8 },
  end: { textAlign: 'center' },
  center: { alignSelf: 'center' },
  sheet: { margin: 16, borderRadius: 24, maxHeight: '90%' },
  sheetContent: { padding: 20, gap: 12 },
  pair: { flexDirection: 'row', gap: 8 },
  flex: { flex: 1 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 8 },
});
