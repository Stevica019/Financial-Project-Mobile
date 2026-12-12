import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button } from 'react-native-paper';

import { confirmAction } from '@/components/confirm';
import { AmountField, SelectField } from '@/components/fields';
import { FormLayout, useFormErrors } from '@/components/FormLayout';
import { EmptyState, ErrorState, LoadingState, MessageBox } from '@/components/states';
import { api } from '@/lib/api';
import { formatMonth } from '@/lib/dates';
import { amountError } from '@/lib/money';
import { useBudgets, useCategories, useFinanceMutation, useUserContext } from '@/lib/queries';
import type { BudgetProgress, Category } from '@/lib/types';

const FIELDS = ['category_id', 'amount', 'month'];

export default function BudgetFormScreen() {
  const params = useLocalSearchParams<{ id?: string; month?: string }>();
  const { currentMonth } = useUserContext();
  const month = params.month && /^\d{4}-\d{2}$/.test(params.month) ? params.month : currentMonth;
  const id = params.id ? Number(params.id) : null;
  const budgets = useBudgets(month);
  const categories = useCategories();

  const failed = [budgets, categories].find((query) => query.isError && !query.data);
  if (failed) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} />;
  if (!budgets.data || !categories.data) return <LoadingState />;

  const budget = id !== null ? budgets.data.find((item) => item.id === id) : undefined;
  if (id !== null && !budget) return <ErrorState error={new Error('This budget no longer exists.')} />;

  const expenseCategories = categories.data.filter((category) => category.type === 'expense');
  if (expenseCategories.length === 0) {
    return (
      <EmptyState
        icon="shape-outline"
        title="No expense categories"
        message="Budgets are set per expense category. Add one first."
        action={<Button mode="contained" onPress={() => router.replace({ pathname: '/category-form', params: { type: 'expense' } })}>Add category</Button>}
      />
    );
  }

  // One budget per category and month: offer the categories still free (plus this budget's own).
  const taken = new Set(budgets.data.filter((item) => item.id !== id).map((item) => item.category_id));
  return (
    <BudgetForm
      budget={budget ?? null}
      month={month}
      categories={expenseCategories.filter((category) => !taken.has(category.id))}
    />
  );
}

function BudgetForm({ budget, month, categories }: { budget: BudgetProgress | null; month: string; categories: Category[] }) {
  const { currency } = useUserContext();
  const [categoryId, setCategoryId] = useState<number | null>(budget?.category_id ?? null);
  const [amount, setAmount] = useState(budget?.amount ?? '');
  const form = useFormErrors(FIELDS);

  const save = useFinanceMutation({
    mutationFn: (body: Record<string, unknown>) => (budget ? api.put(`/budgets/${budget.id}`, body) : api.post('/budgets', body)),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });
  const remove = useFinanceMutation({
    mutationFn: () => api.delete(`/budgets/${budget?.id}`),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });

  const submit = () => {
    const valid = form.check({
      category_id: categoryId ? null : 'Choose an expense category.',
      amount: amountError(amount),
    });
    if (!valid) return;
    save.mutate({ category_id: categoryId, month, amount: amount.trim() });
  };

  const confirmDelete = async () => {
    if (await confirmAction('Delete budget?', `The ${budget?.name} budget for ${formatMonth(month)} will be deleted. Your expenses are not affected.`)) {
      remove.mutate();
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: budget ? 'Edit budget' : 'New budget' }} />
      <FormLayout
        onSubmit={submit}
        submitting={save.isPending || remove.isPending}
        submitLabel={budget ? 'Save changes' : 'Create budget'}
        onDelete={budget ? confirmDelete : undefined}
        deleteLabel="Delete budget"
        formError={form.formError}
        intro={<MessageBox tone="info">Monthly limit for {formatMonth(month)}.</MessageBox>}>
        <SelectField
          label="Expense category"
          value={categoryId}
          options={categories.map((category) => ({ value: category.id, label: category.name }))}
          onChange={setCategoryId}
          searchable={categories.length > 10}
          error={form.error('category_id')}
          helper={categories.length === 0 ? 'Every expense category already has a budget this month.' : undefined}
        />
        <AmountField label="Monthly limit" value={amount} onChangeText={setAmount} currency={currency} error={form.error('amount')} />
      </FormLayout>
    </>
  );
}
