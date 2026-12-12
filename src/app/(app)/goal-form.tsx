import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { SegmentedButtons, Text } from 'react-native-paper';

import { confirmAction } from '@/components/confirm';
import { AmountField, DateField, TextField } from '@/components/fields';
import { FormLayout, useFormErrors } from '@/components/FormLayout';
import { ErrorState, LoadingState, MessageBox } from '@/components/states';
import { api } from '@/lib/api';
import { dateOnly } from '@/lib/dates';
import { GOAL_STATUS_LABELS } from '@/lib/labels';
import { amountError } from '@/lib/money';
import { useFinanceMutation, useGoals, useUserContext } from '@/lib/queries';
import type { GoalStatus, SavingsGoal } from '@/lib/types';
import { optionalText, requiredText } from '@/lib/validation';

const FIELDS = ['name', 'target_amount', 'current_amount', 'target_date', 'description', 'status'];

export default function GoalFormScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const goals = useGoals();

  if (id !== null && goals.isPending) return <LoadingState />;
  if (id !== null && !goals.data) return <ErrorState error={goals.error} onRetry={() => goals.refetch()} />;
  const goal = id !== null ? goals.data?.find((item) => item.id === id) : undefined;
  if (id !== null && !goal) return <ErrorState error={new Error('This goal no longer exists.')} />;

  return <GoalForm goal={goal ?? null} />;
}

function GoalForm({ goal }: { goal: SavingsGoal | null }) {
  const { currency } = useUserContext();
  const [name, setName] = useState(goal?.name ?? '');
  const [target, setTarget] = useState(goal?.target_amount ?? '');
  const [saved, setSaved] = useState(goal?.current_amount ?? '0.00');
  const [targetDate, setTargetDate] = useState<string | null>(dateOnly(goal?.target_date));
  const [description, setDescription] = useState(goal?.description ?? '');
  const [status, setStatus] = useState<GoalStatus>(goal?.status ?? 'active');
  const form = useFormErrors(FIELDS);

  const save = useFinanceMutation({
    mutationFn: (body: Record<string, unknown>) =>
      goal ? api.put(`/savings-goals/${goal.id}`, body) : api.post('/savings-goals', body),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });
  const remove = useFinanceMutation({
    mutationFn: () => api.delete(`/savings-goals/${goal?.id}`),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });

  const submit = () => {
    const valid = form.check({
      name: requiredText(name, 'a name', 100),
      target_amount: amountError(target),
      current_amount: amountError(saved, { allowZero: true }),
      description: optionalText(description, 1000),
    });
    if (!valid) return;
    save.mutate({
      name: name.trim(),
      target_amount: target.trim(),
      current_amount: saved.trim(),
      target_date: targetDate,
      description: description.trim() || null,
      status,
    });
  };

  const confirmDelete = async () => {
    if (await confirmAction('Delete goal?', `"${goal?.name}" and its recorded progress will be deleted. No account balance changes.`)) remove.mutate();
  };

  return (
    <>
      <Stack.Screen options={{ title: goal ? 'Edit goal' : 'New savings goal' }} />
      <FormLayout
        onSubmit={submit}
        submitting={save.isPending || remove.isPending}
        submitLabel={goal ? 'Save changes' : 'Create goal'}
        onDelete={goal ? confirmDelete : undefined}
        deleteLabel="Delete goal"
        formError={form.formError}
        intro={<MessageBox tone="info">Updating the saved amount doesn't create a transaction or change any balance.</MessageBox>}>
        <TextField label="Name" value={name} onChangeText={setName} maxLength={100} error={form.error('name')} />
        <AmountField label="Target amount" value={target} onChangeText={setTarget} currency={currency} error={form.error('target_amount')} />
        <AmountField
          label="Saved so far"
          value={saved}
          onChangeText={setSaved}
          currency={currency}
          error={form.error('current_amount')}
          helper="May go over the target."
        />
        <DateField
          label="Target date (optional)"
          value={targetDate}
          onChange={setTargetDate}
          clearable
          error={form.error('target_date')}
        />
        <TextField
          label="Description (optional)"
          value={description}
          onChangeText={setDescription}
          multiline
          maxLength={1000}
          error={form.error('description')}
        />
        <Text variant="labelLarge">Status</Text>
        <SegmentedButtons
          value={status}
          onValueChange={(value) => setStatus(value as GoalStatus)}
          buttons={(Object.keys(GOAL_STATUS_LABELS) as GoalStatus[]).map((value) => ({ value, label: GOAL_STATUS_LABELS[value] }))}
        />
        <Text variant="bodySmall">Reaching the target doesn't change the status automatically. You can reopen a goal at any time.</Text>
      </FormLayout>
    </>
  );
}
