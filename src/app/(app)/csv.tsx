import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, List, Text } from 'react-native-paper';

import { MoneyText } from '@/components/MoneyText';
import { Screen, Section } from '@/components/Screen';
import { MessageBox } from '@/components/states';
import { useToast } from '@/components/Toast';
import { ApiError, errorMessage } from '@/lib/api';
import {
  confirmImport,
  csvFilename,
  exportCsv,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_RECORDS,
  parseRowErrorKey,
  pickCsvFile,
  pickedFileSize,
  previewImport,
  type PickedFile,
} from '@/lib/csv';
import { formatDate } from '@/lib/dates';
import { useAccounts, useCategories, useFinanceMutation, useUserContext } from '@/lib/queries';
import { useAppTheme } from '@/lib/theme';
import type { ImportPreview, ImportResult } from '@/lib/types';

type RowError = { row: number | null; field: string; message: string };

export default function CsvScreen() {
  const theme = useAppTheme();
  const toast = useToast();
  const { today } = useUserContext();
  const accounts = useAccounts();
  const categories = useCategories();
  const muted = { color: theme.colors.onSurfaceVariant };

  const [downloading, setDownloading] = useState<'template' | 'all' | null>(null);
  const [file, setFile] = useState<PickedFile | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [rowErrors, setRowErrors] = useState<RowError[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [previewing, setPreviewing] = useState(false);

  const download = async (kind: 'template' | 'all') => {
    setDownloading(kind);
    try {
      await exportCsv(
        kind === 'template' ? { scope: 'history', template: true } : { scope: 'history' },
        kind === 'template' ? 'finance-import-template.csv' : csvFilename('all-activity', today),
      );
    } catch (error) {
      toast.show(errorMessage(error));
    } finally {
      setDownloading(null);
    }
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setRowErrors([]);
    setProblem(null);
  };

  const choose = async () => {
    setResult(null);
    reset();
    const picked = await pickCsvFile().catch((error: unknown) => {
      setProblem(errorMessage(error));
      return null;
    });
    if (!picked) return;
    setFile(picked);
    if (pickedFileSize(picked) > MAX_IMPORT_BYTES) {
      setProblem('This file is larger than 2 MB. Split it into smaller files.');
      return;
    }
    setPreviewing(true);
    try {
      setPreview(await previewImport(picked));
    } catch (error) {
      if (error instanceof ApiError && error.status === 422) {
        const rows: RowError[] = [];
        const general: string[] = [];
        for (const [key, messages] of Object.entries(error.fieldErrors)) {
          const { row, field } = parseRowErrorKey(key);
          if (row === null) general.push(messages[0]);
          else rows.push({ row, field, message: messages[0] });
        }
        setRowErrors(rows.sort((a, b) => (a.row ?? 0) - (b.row ?? 0)));
        setProblem(general.length ? general.join('\n') : 'Some rows have errors. Fix them in the file, then choose it again.');
      } else {
        setProblem(errorMessage(error));
      }
    } finally {
      setPreviewing(false);
    }
  };

  const importMutation = useFinanceMutation({
    mutationFn: (token: string) => confirmImport(token),
    onSuccess: (data) => {
      setResult(data);
      reset();
    },
    onError: (error) => setProblem(errorMessage(error)),
  });

  return (
    <Screen>
      <Section title="Export">
        <Text variant="bodyMedium" style={muted}>
          Save or share a CSV file of all your income, expenses and transfers, or the empty template to fill in.
        </Text>
        <View style={styles.buttons}>
          <Button mode="contained-tonal" icon="download" onPress={() => download('all')} loading={downloading === 'all'} disabled={downloading !== null}>
            All activity
          </Button>
          <Button mode="outlined" icon="file-outline" onPress={() => download('template')} loading={downloading === 'template'} disabled={downloading !== null}>
            Blank template
          </Button>
        </View>
      </Section>

      <Section title="Import">
        <Text variant="bodyMedium" style={muted}>
          Use the template's columns. Each row needs your account and category IDs (listed below) and your currency. Up to 2 MB and {MAX_IMPORT_RECORDS} records. Rows that exactly match existing activity are skipped, and the same file can't be imported twice.
        </Text>
        {result ? (
          <MessageBox tone={result.already_imported ? 'warning' : 'success'}>
            {result.already_imported
              ? 'This file was already imported. Nothing was added.'
              : `Imported ${result.imported} ${result.imported === 1 ? 'record' : 'records'}${result.skipped ? `, skipped ${result.skipped} duplicate${result.skipped === 1 ? '' : 's'}` : ''}.`}
          </MessageBox>
        ) : null}
        <Button mode="contained" icon="file-upload-outline" onPress={choose} loading={previewing} disabled={previewing || importMutation.isPending}>
          {file ? 'Choose another file' : 'Choose CSV file'}
        </Button>
        {file ? (
          <Text variant="bodySmall" style={muted}>
            Selected: {file.name}
          </Text>
        ) : null}
        {problem ? <MessageBox>{problem}</MessageBox> : null}
        {rowErrors.length > 0 ? (
          <View>
            {rowErrors.map((error) => (
              <List.Item
                key={`${error.row}-${error.field}`}
                title={`Row ${error.row} · ${error.field.replace(/_/g, ' ')}`}
                description={error.message}
                descriptionNumberOfLines={3}
                left={(props) => <List.Icon {...props} icon="alert-circle-outline" color={theme.colors.error} />}
              />
            ))}
            {rowErrors.length >= 50 ? (
              <Text variant="bodySmall" style={muted}>
                Showing the first 50 errors.
              </Text>
            ) : null}
          </View>
        ) : null}
        {preview ? (
          <ImportPreviewView
            preview={preview}
            importing={importMutation.isPending}
            onConfirm={() => importMutation.mutate(preview.token)}
            onCancel={reset}
          />
        ) : null}
      </Section>

      <Section title="IDs for your file">
        <Text variant="labelLarge">Accounts</Text>
        {(accounts.data ?? []).map((account) => (
          <IdRow key={account.id} id={account.id} name={account.name} note={account.is_active ? undefined : 'archived, no new activity'} />
        ))}
        {accounts.data?.length === 0 ? <Text variant="bodySmall" style={muted}>No accounts yet.</Text> : null}
        <Divider />
        <Text variant="labelLarge">Categories</Text>
        {(categories.data ?? []).map((category) => (
          <IdRow key={category.id} id={category.id} name={category.name} note={category.type} />
        ))}
        {accounts.isError || categories.isError ? <MessageBox>Couldn't load the IDs. Go back and open this screen again.</MessageBox> : null}
      </Section>
    </Screen>
  );
}

function ImportPreviewView({ preview, importing, onConfirm, onCancel }: {
  preview: ImportPreview;
  importing: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const theme = useAppTheme();
  const muted = { color: theme.colors.onSurfaceVariant };
  const fresh = Math.max(0, preview.total - preview.duplicates);
  return (
    <View style={styles.preview}>
      <Text variant="titleMedium" accessibilityRole="header">
        Preview
      </Text>
      <View style={styles.buttons}>
        <Chip icon="file-table-outline">{preview.total} records</Chip>
        <Chip icon="content-duplicate">{preview.duplicates} duplicates</Chip>
        <Chip icon="plus-circle-outline">{fresh} new</Chip>
      </View>
      {preview.already_imported ? (
        <MessageBox tone="warning">You already imported this exact file. Confirming will not add anything.</MessageBox>
      ) : null}
      <Text variant="bodySmall" style={muted}>
        {preview.rows.length < preview.total ? `First ${preview.rows.length} rows:` : 'All rows:'}
      </Text>
      {preview.rows.map((row, index) => (
        <View key={index} style={[styles.previewRow, { borderBottomColor: theme.colors.outlineVariant }]}>
          <View style={styles.flex}>
            <Text variant="bodyMedium" numberOfLines={1}>
              {row.description || (row.type === 'transfer' ? 'Transfer' : row.category_name || row.type)}
            </Text>
            <Text variant="bodySmall" style={muted} numberOfLines={1}>
              {row.type} · {formatDate(row.date)} ·{' '}
              {row.type === 'transfer'
                ? `${row.source_account_name || `#${row.source_account_id}`} → ${row.destination_account_name || `#${row.destination_account_id}`}`
                : row.account_name || `#${row.account_id}`}
            </Text>
          </View>
          <MoneyText amount={row.amount} currency={row.currency} variant="bodyMedium" />
        </View>
      ))}
      <Text variant="bodySmall" style={muted}>
        The preview expires after 30 minutes. Everything is checked again when you confirm, and nothing is saved if any row fails.
      </Text>
      <View style={styles.buttons}>
        <Button mode="contained" icon="check" onPress={onConfirm} loading={importing} disabled={importing}>
          Import {fresh} {fresh === 1 ? 'record' : 'records'}
        </Button>
        <Button onPress={onCancel} disabled={importing}>
          Cancel
        </Button>
      </View>
    </View>
  );
}

function IdRow({ id, name, note }: { id: number; name: string; note?: string }) {
  const theme = useAppTheme();
  return (
    <View style={styles.idRow} accessible accessibilityLabel={`ID ${id}: ${name}${note ? `, ${note}` : ''}`}>
      <Text variant="labelLarge" style={[styles.id, { color: theme.colors.primary }]}>
        {id}
      </Text>
      <Text variant="bodyMedium" style={styles.flex} numberOfLines={1}>
        {name}
      </Text>
      {note ? (
        <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  preview: { gap: 8 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth },
  flex: { flex: 1 },
  idRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  id: { width: 48, fontVariant: ['tabular-nums'] },
});
