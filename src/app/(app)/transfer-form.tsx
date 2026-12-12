import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button } from 'react-native-paper';

import { confirmAction } from '@/components/confirm';
import { AmountField, DateField, SelectField, TextField } from '@/components/fields';
import { FormLayout, useFormErrors } from '@/components/FormLayout';
import { EmptyState, ErrorState, LoadingState, MessageBox } from '@/components/states';
import { api } from '@/lib/api';
import { amountError } from '@/lib/money';
import { useAccounts, useFinanceMutation, useTransfer, useUserContext } from '@/lib/queries';
import type { Account, Transfer } from '@/lib/types';
import { optionalText } from '@/lib/validation';

const FIELDS = ['source_account_id', 'destination_account_id', 'amount', 'date', 'description'];

export default function TransferFormScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const transfer = useTransfer(id);
  const accounts = useAccounts();

  const failed = [transfer, accounts].find((query) => query.isError && !query.data);
  if (failed) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} />;
  if ((id !== null && !transfer.data) || !accounts.data) return <LoadingState />;

  if (!transfer.data && accounts.data.filter((account) => account.is_active).length < 2) {
    return (
      <EmptyState
        icon="bank-transfer"
        title="You need two active accounts"
        message="A transfer moves money between two of your active accounts."
        action={<Button mode="contained" onPress={() => router.replace('/account-form')}>Add account</Button>}
      />
    );
  }

  return <TransferForm transfer={transfer.data ?? null} accounts={accounts.data} />;
}

function TransferForm({ transfer, accounts }: { transfer: Transfer | null; accounts: Account[] }) {
  const { today, currency } = useUserContext();
  const [sourceId, setSourceId] = useState<number | null>(transfer?.source_account_id ?? null);
  const [destinationId, setDestinationId] = useState<number | null>(transfer?.destination_account_id ?? null);
  const [amount, setAmount] = useState(transfer?.amount ?? '');
  const [date, setDate] = useState<string | null>(transfer?.date ?? today);
  const [description, setDescription] = useState(transfer?.description ?? '');
  const form = useFormErrors(FIELDS);

  // New endpoints must be active; an archived account may stay in its current role.
  const optionsFor = (currentId: number | undefined) =>
    accounts
      .filter((account) => account.is_active || account.id === currentId)
      .map((account) => ({
        value: account.id,
        label: account.name,
        description: account.is_active ? undefined : 'Archived (kept in place)',
      }));

  const source = accounts.find((account) => account.id === sourceId);
  const destination = accounts.find((account) => account.id === destinationId);
  const earliest = [source?.opening_date, destination?.opening_date].filter(Boolean).sort().pop() ?? null;

  const save = useFinanceMutation({
    mutationFn: (body: Record<string, unknown>) =>
      transfer ? api.put(`/transfers/${transfer.id}`, body) : api.post('/transfers', body),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });

  const remove = useFinanceMutation({
    mutationFn: () => api.delete(`/transfers/${transfer?.id}`),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });

  const submit = () => {
    const valid = form.check({
      source_account_id: sourceId ? null : 'Choose the account the money leaves.',
      destination_account_id: !destinationId
        ? 'Choose the account the money goes to.'
        : destinationId === sourceId
          ? 'Choose a different destination account.'
          : null,
      amount: amountError(amount),
      date: !date
        ? 'Choose the date.'
        : date > today
          ? 'The date cannot be in the future.'
          : earliest && date < earliest
            ? "The date can't be before either account's opening date."
            : null,
      description: optionalText(description, 255),
    });
    if (!valid) return;
    save.mutate({
      source_account_id: sourceId,
      destination_account_id: destinationId,
      amount: amount.trim(),
      date,
      description: description.trim() || null,
    });
  };

  const confirmDelete = async () => {
    if (await confirmAction('Delete transfer?', 'The transfer will be removed from both accounts.')) remove.mutate();
  };

  return (
    <>
      <Stack.Screen options={{ title: transfer ? 'Edit transfer' : 'New transfer' }} />
      <FormLayout
        onSubmit={submit}
        submitting={save.isPending || remove.isPending}
        submitLabel={transfer ? 'Save changes' : 'Save transfer'}
        onDelete={transfer ? confirmDelete : undefined}
        deleteLabel="Delete transfer"
        formError={form.formError}
        intro={<MessageBox tone="info">Transfers change both account balances but not your total balance, income or expenses.</MessageBox>}>
        <SelectField
          label="From account"
          value={sourceId}
          options={optionsFor(transfer?.source_account_id)}
          onChange={setSourceId}
          error={form.error('source_account_id')}
        />
        <SelectField
          label="To account"
          value={destinationId}
          options={optionsFor(transfer?.destination_account_id).filter((option) => option.value !== sourceId)}
          onChange={setDestinationId}
          error={form.error('destination_account_id')}
        />
        <AmountField label="Amount" value={amount} onChangeText={setAmount} currency={currency} error={form.error('amount')} />
        <DateField
          label="Date"
          value={date}
          onChange={setDate}
          minimumDate={earliest}
          maximumDate={today}
          error={form.error('date')}
        />
        <TextField
          label="Description (optional)"
          value={description}
          onChangeText={setDescription}
          maxLength={255}
          error={form.error('description')}
        />
      </FormLayout>
    </>
  );
}
