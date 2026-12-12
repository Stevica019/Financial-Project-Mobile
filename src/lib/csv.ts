import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { api, requestText, type Query } from './api';
import type { ImportPreview, ImportResult } from './types';

/** Server limits for imports, checked early so the user gets a quick answer. */
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
export const MAX_IMPORT_RECORDS = 1000;

/**
 * Downloads a CSV export (filtered activity, all activity or the blank template)
 * and opens the system share sheet so the user can save or send it.
 */
export async function exportCsv(query: Query, filename: string) {
  const text = await requestText('/activity/export', query);
  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  // Keep the UTF-8 BOM the server sends so spreadsheet apps detect the encoding.
  await file.write(text.startsWith('﻿') ? text : `﻿${text}`);
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing files is not available on this device.');
  }
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
    dialogTitle: 'Save or share the CSV file',
  });
}

export function csvFilename(label: string, today: string) {
  return `finance-${label}-${today}.csv`;
}

export type PickedFile = DocumentPicker.DocumentPickerAsset;

export async function pickCsvFile(): Promise<PickedFile | null> {
  // Phones report CSV files under many MIME types, so accept any file and let the server check it.
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
  if (result.canceled || !result.assets?.length) return null;
  return result.assets[0];
}

export function pickedFileSize(asset: PickedFile): number {
  if (typeof asset.size === 'number') return asset.size;
  try {
    return new File(asset.uri).size ?? 0;
  } catch {
    return 0;
  }
}

export function previewImport(asset: PickedFile) {
  const form = new FormData();
  // React Native uploads a local file from a { uri, name, type } descriptor.
  form.append('file', {
    uri: asset.uri,
    name: asset.name || 'import.csv',
    type: asset.mimeType || 'text/csv',
  } as unknown as Blob);
  return api.upload<ImportPreview>('/activity/import/preview', form);
}

export function confirmImport(token: string) {
  return api.post<ImportResult>('/activity/import', { token });
}

/** "row_5.amount" -> { row: 5, field: "amount" } for listing row errors. */
export function parseRowErrorKey(key: string): { row: number | null; field: string } {
  const match = /^row_(\d+)\.(.+)$/.exec(key);
  return match ? { row: Number(match[1]), field: match[2] } : { row: null, field: key };
}
