import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { SegmentedButtons, Text } from 'react-native-paper';

import { confirmAction } from '@/components/confirm';
import { TextField } from '@/components/fields';
import { FormLayout, useFormErrors } from '@/components/FormLayout';
import { ErrorState, LoadingState } from '@/components/states';
import { api } from '@/lib/api';
import { useCategories, useFinanceMutation } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';
import type { Category, EntryType } from '@/lib/types';
import { requiredText } from '@/lib/validation';

const FIELDS = ['name', 'type'];

export default function CategoryFormScreen() {
  const params = useLocalSearchParams<{ id?: string; type?: string }>();
  const id = params.id ? Number(params.id) : null;
  const categories = useCategories();

  if (categories.isPending) return <LoadingState />;
  if (!categories.data) return <ErrorState error={categories.error} onRetry={() => categories.refetch()} />;
  const category = id !== null ? categories.data.find((item) => item.id === id) : undefined;
  if (id !== null && !category) return <ErrorState error={new Error('This category no longer exists.')} />;

  return <CategoryForm category={category ?? null} initialType={params.type === 'income' ? 'income' : 'expense'} />;
}

function CategoryForm({ category, initialType }: { category: Category | null; initialType: EntryType }) {
  const theme = useAppTheme();
  const [name, setName] = useState(category?.name ?? '');
  const [type, setType] = useState<EntryType>(category?.type ?? initialType);
  const form = useFormErrors(FIELDS);

  const save = useFinanceMutation({
    mutationFn: (body: Record<string, unknown>) =>
      category ? api.put(`/categories/${category.id}`, body) : api.post('/categories', body),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });
  const remove = useFinanceMutation({
    mutationFn: () => api.delete(`/categories/${category?.id}`),
    onSuccess: () => router.back(),
    onError: form.fromServer,
  });

  const submit = () => {
    if (!form.check({ name: requiredText(name, 'a name', 100) })) return;
    save.mutate({ name: name.trim(), type });
  };

  const confirmDelete = async () => {
    if (await confirmAction('Delete category?', `"${category?.name}" will be deleted. Categories in use can't be deleted.`)) remove.mutate();
  };

  return (
    <>
      <Stack.Screen options={{ title: category ? 'Edit category' : 'New category' }} />
      <FormLayout
        onSubmit={submit}
        submitting={save.isPending || remove.isPending}
        submitLabel={category ? 'Save changes' : 'Create category'}
        onDelete={category ? confirmDelete : undefined}
        deleteLabel="Delete category"
        formError={form.formError}>
        <TextField label="Name" value={name} onChangeText={setName} maxLength={100} error={form.error('name')} />
        <SegmentedButtons
          value={type}
          onValueChange={(value) => setType(value as EntryType)}
          buttons={[
            { value: 'expense', label: 'Expense' },
            { value: 'income', label: 'Income' },
          ]}
        />
        {form.error('type') ? (
          <Text variant="bodySmall" style={{ color: theme.colors.error }}>
            {form.error('type')}
          </Text>
        ) : null}
      </FormLayout>
    </>
  );
}
