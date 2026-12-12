import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AmountField, DateField, SelectField, TextField } from '@/components/fields';
import { FormLayout, useFormErrors } from '@/components/FormLayout';
import { ErrorState, LoadingState, MessageBox } from '@/components/states';
import { api } from '@/lib/api';
import { ACCOUNT_TYPE_LABELS, ACCOUNT_TYPES } from '@/lib/labels';
import { amountError } from '@/lib/money';
import { useAccount, useFinanceMutation, useUserContext } from '@/lib/queries';
import type { Account, AccountType } from '@/lib/types';
import { optionalText, requiredText } from '@/lib/validation';

const FIELDS = ['name', 'type', 'opening_balance', 'opening_date', 'description'];

export default function AccountFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const accountId = id ? Number(id) : null;
  const account = useAccount(accountId);

  if (accountId !== null && account.isPending) return <LoadingState />;
  if (accountId !== null && !account.data) return <ErrorState error={account.error} onRetry={() => account.refetch()} />;
  return <AccountForm account={account.data ?? null} />;
}

function AccountForm({ account }: { account: Account | null }) {
  const { today, currency, user } = useUserContext();
  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState<AccountType | null>(account?.type ?? null);
  const [openingBalance, setOpeningBalance] = useState(account?.opening_balance ?? '0.00');
  const [openingDate, setOpeningDate] = useState<string | null>(account?.opening_date ?? today);
  const [description, setDescription] = useState(account?.description ?? '');
  const form = useFormErrors(FIELDS);

  const save = useFinanceMutation({
    mutationFn: (body: Record<string, unknown>) =>
      account ? api.put(`/accounts/${account.id}`, body) : api.post('/accounts', body),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });

  const submit = () => {
    const valid = form.check({
      name: requiredText(name, 'a name', 100),
      type: type ? null : 'Choose an account type.',
      opening_balance: amountError(openingBalance, { allowNegative: true, allowZero: true }),
      opening_date: !openingDate ? 'Choose the opening date.' : openingDate > today ? 'The opening date cannot be in the future.' : null,
      description: optionalText(description, 1000),
    });
    if (!valid) return;
    save.mutate({
      name: name.trim(),
      type,
      opening_balance: openingBalance.trim(),
      opening_date: openingDate,
      description: description.trim() || null,
    });
  };

  return (
    <>
      <Stack.Screen options={{ title: account ? 'Edit account' : 'New account' }} />
      <FormLayout
        onSubmit={submit}
        submitting={save.isPending}
        submitLabel={account ? 'Save changes' : 'Create account'}
        formError={form.formError}
        intro={
          !account && !user?.currency_locked ? (
            <MessageBox tone="info">Creating your first account locks your currency ({currency}) permanently.</MessageBox>
          ) : null
        }>
        <TextField label="Name" value={name} onChangeText={setName} maxLength={100} error={form.error('name')} />
        <SelectField
          label="Type"
          value={type}
          options={ACCOUNT_TYPES.map((value) => ({ value, label: ACCOUNT_TYPE_LABELS[value] }))}
          onChange={setType}
          error={form.error('type')}
        />
        <AmountField
          label="Opening balance"
          value={openingBalance}
          onChangeText={setOpeningBalance}
          allowNegative
          currency={currency}
          error={form.error('opening_balance')}
          helper="The balance at the start of the opening date. May be zero or negative (for example, credit card debt)."
        />
        <DateField
          label="Opening date"
          value={openingDate}
          onChange={setOpeningDate}
          maximumDate={today}
          error={form.error('opening_date')}
          helper="Activity can't be recorded before this date."
        />
        <TextField
          label="Description (optional)"
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={1000}
          error={form.error('description')}
        />
      </FormLayout>
    </>
  );
}
