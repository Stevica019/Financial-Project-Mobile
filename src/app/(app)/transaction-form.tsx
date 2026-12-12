import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, HelperText, SegmentedButtons } from 'react-native-paper';

import { confirmAction } from '@/components/confirm';
import { AmountField, DateField, SelectField, TextField } from '@/components/fields';
import { FormLayout, useFormErrors } from '@/components/FormLayout';
import { EmptyState, ErrorState, LoadingState } from '@/components/states';
import { api } from '@/lib/api';
import { amountError } from '@/lib/money';
import { useAccounts, useCategories, useFinanceMutation, useTransaction, useUserContext } from '@/lib/queries';
import type { Account, Category, EntryType, Transaction } from '@/lib/types';
import { optionalText, requiredText } from '@/lib/validation';

const FIELDS = ['type', 'account_id', 'category_id', 'amount', 'date', 'description', 'notes'];

export default function TransactionFormScreen() {
  const params = useLocalSearchParams<{ id?: string; type?: string }>();
  const id = params.id ? Number(params.id) : null;
  const entry = useTransaction(id);
  const accounts = useAccounts();
  const categories = useCategories();

  const failed = [entry, accounts, categories].find((query) => query.isError && !query.data);
  if (failed) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} />;
  if ((id !== null && !entry.data) || !accounts.data || !categories.data) return <LoadingState />;

  const usable = accounts.data.filter((account) => account.is_active || account.id === entry.data?.account_id);
  if (usable.length === 0) {
    return (
      <EmptyState
        icon="bank-outline"
        title="Add an active account first"
        message="Income and expenses are recorded against one of your active accounts."
        action={<Button mode="contained" onPress={() => router.replace('/account-form')}>Add account</Button>}
      />
    );
  }

  const initialType: EntryType = params.type === 'income' ? 'income' : 'expense';
  return (
    <TransactionForm
      entry={entry.data ?? null}
      initialType={initialType}
      accounts={usable}
      categories={categories.data}
    />
  );
}

function TransactionForm({ entry, initialType, accounts, categories }: {
  entry: Transaction | null;
  initialType: EntryType;
  accounts: Account[];
  categories: Category[];
}) {
  const { today, currency } = useUserContext();
  const [type, setType] = useState<EntryType>(entry?.type ?? initialType);
  const [accountId, setAccountId] = useState<number | null>(entry?.account_id ?? (accounts.length === 1 ? accounts[0].id : null));
  const [categoryId, setCategoryId] = useState<number | null>(entry?.category_id ?? null);
  const [amount, setAmount] = useState(entry?.amount ?? '');
  const [date, setDate] = useState<string | null>(entry?.date ?? today);
  const [description, setDescription] = useState(entry?.description ?? '');
  const [notes, setNotes] = useState(entry?.notes ?? '');
  const form = useFormErrors(FIELDS);

  const account = accounts.find((item) => item.id === accountId);
  const typeCategories = categories.filter((category) => category.type === type);

  const save = useFinanceMutation({
    mutationFn: (body: Record<string, unknown>) =>
      entry ? api.put(`/transactions/${entry.id}`, body) : api.post('/transactions', body),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });

  const remove = useFinanceMutation({
    mutationFn: () => api.delete(`/transactions/${entry?.id}`),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });

  const changeType = (next: EntryType) => {
    setType(next);
    // Categories belong to one type; keep the choice only if it still matches.
    if (!categories.some((category) => category.id === categoryId && category.type === next)) setCategoryId(null);
  };

  const submit = () => {
    const valid = form.check({
      account_id: accountId ? null : 'Choose an account.',
      category_id: typeCategories.some((category) => category.id === categoryId) ? null : `Choose an ${type} category.`,
      amount: amountError(amount),
      date: !date
        ? 'Choose the date.'
        : date > today
          ? 'The date cannot be in the future.'
          : account && date < account.opening_date
            ? "The date can't be before the account's opening date."
            : null,
      description: requiredText(description, 'a description', 255),
      notes: optionalText(notes, 5000),
    });
    if (!valid) return;
    save.mutate({
      type,
      account_id: accountId,
      category_id: categoryId,
      amount: amount.trim(),
      date,
      description: description.trim(),
      notes: notes.trim() || null,
    });
  };

  const confirmDelete = async () => {
    if (await confirmAction('Delete entry?', `"${entry?.description}" will be deleted and every balance updated.`)) remove.mutate();
  };

  return (
    <>
      <Stack.Screen options={{ title: entry ? `Edit ${entry.type}` : type === 'income' ? 'New income' : 'New expense' }} />
      <FormLayout
        onSubmit={submit}
        submitting={save.isPending || remove.isPending}
        submitLabel={entry ? 'Save changes' : 'Save entry'}
        onDelete={entry ? confirmDelete : undefined}
        deleteLabel="Delete entry"
        formError={form.formError}>
        <SegmentedButtons
          value={type}
          onValueChange={(value) => changeType(value as EntryType)}
          buttons={[
            { value: 'expense', label: 'Expense', icon: 'arrow-top-right' },
            { value: 'income', label: 'Income', icon: 'arrow-bottom-left' },
          ]}
        />
        {form.error('type') ? <HelperText type="error" visible>{form.error('type')}</HelperText> : null}
        <SelectField
          label="Account"
          value={accountId}
          options={accounts.map((item) => ({
            value: item.id,
            label: item.name,
            description: item.is_active ? undefined : 'Archived (corrections only)',
          }))}
          onChange={setAccountId}
          error={form.error('account_id')}
        />
        <SelectField
          label="Category"
          value={categoryId}
          options={typeCategories.map((category) => ({ value: category.id, label: category.name }))}
          onChange={setCategoryId}
          searchable={typeCategories.length > 10}
          error={form.error('category_id')}
          helper={typeCategories.length === 0 ? `You have no ${type} categories. Add one under More › Categories.` : undefined}
        />
        <AmountField label="Amount" value={amount} onChangeText={setAmount} currency={currency} error={form.error('amount')} />
        <DateField
          label="Date"
          value={date}
          onChange={setDate}
          minimumDate={account?.opening_date}
          maximumDate={today}
          error={form.error('date')}
        />
        <TextField label="Description" value={description} onChangeText={setDescription} maxLength={255} error={form.error('description')} />
        <TextField
          label="Notes (optional)"
          value={notes}
          onChangeText={setNotes}
          multiline
          maxLength={5000}
          error={form.error('notes')}
        />
      </FormLayout>
    </>
  );
}
