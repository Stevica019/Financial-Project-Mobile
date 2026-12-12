import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, SegmentedButtons } from 'react-native-paper';

import { confirmAction } from '@/components/confirm';
import { AmountField, DateField, SelectField, TextField } from '@/components/fields';
import { FormLayout, useFormErrors } from '@/components/FormLayout';
import { EmptyState, ErrorState, LoadingState, MessageBox } from '@/components/states';
import { api } from '@/lib/api';
import { dateOnly } from '@/lib/dates';
import { FREQUENCY_LABELS } from '@/lib/labels';
import { amountError } from '@/lib/money';
import { useAccounts, useCategories, useFinanceMutation, useRecurringRules, useUserContext } from '@/lib/queries';
import type { Account, Category, EntryType, Frequency, RecurringRule } from '@/lib/types';
import { optionalText, requiredText } from '@/lib/validation';

const FIELDS = ['type', 'account_id', 'category_id', 'amount', 'description', 'notes', 'frequency', 'start_date', 'end_date'];
const FREQUENCIES = Object.keys(FREQUENCY_LABELS) as Frequency[];

export default function RecurringFormScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const rules = useRecurringRules();
  const accounts = useAccounts();
  const categories = useCategories();

  const failed = [rules, accounts, categories].find((query) => query.isError && !query.data);
  if (failed) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} />;
  if (!rules.data || !accounts.data || !categories.data) return <LoadingState />;

  const rule = id !== null ? rules.data.find((item) => item.id === id) : undefined;
  if (id !== null && !rule) return <ErrorState error={new Error('This rule no longer exists.')} />;

  const usable = accounts.data.filter((account) => account.is_active || account.id === rule?.account_id);
  if (usable.length === 0) {
    return (
      <EmptyState
        icon="bank-outline"
        title="Add an active account first"
        message="Recurring entries are created in one of your active accounts."
        action={<Button mode="contained" onPress={() => router.replace('/account-form')}>Add account</Button>}
      />
    );
  }

  return <RuleForm rule={rule ?? null} accounts={usable} categories={categories.data} />;
}

function RuleForm({ rule, accounts, categories }: { rule: RecurringRule | null; accounts: Account[]; categories: Category[] }) {
  const { today, currency } = useUserContext();
  const [type, setType] = useState<EntryType>(rule?.type ?? 'expense');
  const [accountId, setAccountId] = useState<number | null>(rule?.account_id ?? (accounts.length === 1 ? accounts[0].id : null));
  const [categoryId, setCategoryId] = useState<number | null>(rule?.category_id ?? null);
  const [amount, setAmount] = useState(rule?.amount ?? '');
  const [description, setDescription] = useState(rule?.description ?? '');
  const [notes, setNotes] = useState(rule?.notes ?? '');
  const [frequency, setFrequency] = useState<Frequency>(rule?.frequency ?? 'monthly');
  const [startDate, setStartDate] = useState<string | null>(dateOnly(rule?.start_date) ?? today);
  const [endDate, setEndDate] = useState<string | null>(dateOnly(rule?.end_date));
  const form = useFormErrors(FIELDS);

  const account = accounts.find((item) => item.id === accountId);
  const typeCategories = categories.filter((category) => category.type === type);

  const save = useFinanceMutation({
    mutationFn: (body: Record<string, unknown>) =>
      rule ? api.put(`/recurring-rules/${rule.id}`, body) : api.post('/recurring-rules', body),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });
  const remove = useFinanceMutation({
    mutationFn: () => api.delete(`/recurring-rules/${rule?.id}`),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });

  const changeType = (next: EntryType) => {
    setType(next);
    if (!categories.some((category) => category.id === categoryId && category.type === next)) setCategoryId(null);
  };

  const submit = () => {
    const valid = form.check({
      account_id: accountId ? null : 'Choose an account.',
      category_id: typeCategories.some((category) => category.id === categoryId) ? null : `Choose an ${type} category.`,
      amount: amountError(amount),
      description: requiredText(description, 'a description', 255),
      notes: optionalText(notes, 5000),
      start_date: !startDate
        ? 'Choose the start date.'
        : account && startDate < account.opening_date
          ? "The start date can't be before the account's opening date."
          : null,
      end_date: endDate && startDate && endDate < startDate ? 'The end date cannot be before the start date.' : null,
    });
    if (!valid) return;
    save.mutate({
      type,
      account_id: accountId,
      category_id: categoryId,
      amount: amount.trim(),
      description: description.trim(),
      notes: notes.trim() || null,
      frequency,
      start_date: startDate,
      end_date: endDate,
    });
  };

  const confirmDelete = async () => {
    if (await confirmAction('Delete rule?', `"${rule?.description}" will stop. Entries it already created are kept.`)) remove.mutate();
  };

  return (
    <>
      <Stack.Screen options={{ title: rule ? 'Edit rule' : 'New recurring rule' }} />
      <FormLayout
        onSubmit={submit}
        submitting={save.isPending || remove.isPending}
        submitLabel={rule ? 'Save changes' : 'Create rule'}
        onDelete={rule ? confirmDelete : undefined}
        deleteLabel="Delete rule"
        formError={form.formError}
        intro={
          <MessageBox tone="info">
            {rule
              ? 'Changes apply from today onward. Entries already created are not changed.'
              : 'A start date in the past creates the missed entries from that date.'}
          </MessageBox>
        }>
        <SegmentedButtons
          value={type}
          onValueChange={(value) => changeType(value as EntryType)}
          buttons={[
            { value: 'expense', label: 'Expense', icon: 'arrow-top-right' },
            { value: 'income', label: 'Income', icon: 'arrow-bottom-left' },
          ]}
        />
        <SelectField
          label="Account"
          value={accountId}
          options={accounts.map((item) => ({ value: item.id, label: item.name, description: item.is_active ? undefined : 'Archived' }))}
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
        />
        <AmountField label="Amount" value={amount} onChangeText={setAmount} currency={currency} error={form.error('amount')} />
        <TextField label="Description" value={description} onChangeText={setDescription} maxLength={255} error={form.error('description')} />
        <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} multiline maxLength={5000} error={form.error('notes')} />
        <SelectField
          label="Frequency"
          value={frequency}
          options={FREQUENCIES.map((value) => ({ value, label: FREQUENCY_LABELS[value] }))}
          onChange={(value) => setFrequency(value ?? 'monthly')}
          error={form.error('frequency')}
          helper={frequency === 'monthly' || frequency === 'yearly' ? 'Days missing from a month (such as the 31st) use the last day of that month.' : undefined}
        />
        <DateField
          label="Start date"
          value={startDate}
          onChange={setStartDate}
          minimumDate={account?.opening_date}
          error={form.error('start_date')}
        />
        <DateField
          label="End date (optional)"
          value={endDate}
          onChange={setEndDate}
          minimumDate={startDate}
          clearable
          error={form.error('end_date')}
          helper="The last date an entry can be created. Leave empty to repeat without end."
        />
      </FormLayout>
    </>
  );
}
