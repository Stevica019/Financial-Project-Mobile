import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { Button, Portal } from 'react-native-paper';

import { ApiError, errorMessage, type FieldErrors } from '@/lib/api';
import { useAppTheme } from '@/lib/theme';

import { MessageBox } from './states';

/** Scrollable form with a Save button, an optional Delete button and a form-level error. */
export function FormLayout({ children, onSubmit, submitLabel = 'Save', submitting = false, onDelete, deleteLabel = 'Delete', formError, intro }: {
  children: ReactNode;
  onSubmit: () => void;
  submitLabel?: string;
  submitting?: boolean;
  onDelete?: () => void;
  deleteLabel?: string;
  formError?: string | null;
  intro?: ReactNode;
}) {
  const theme = useAppTheme();
  // Forms open as native modals; on iOS a dialog portalled to the app root would sit behind
  // the modal, so pickers inside the form get their own portal host.
  return (
    <Portal.Host>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <ScrollView
          style={{ backgroundColor: theme.colors.background }}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          {intro}
          {formError ? <MessageBox>{formError}</MessageBox> : null}
          {children}
          <Button mode="contained" onPress={onSubmit} loading={submitting} disabled={submitting} style={styles.submit} contentStyle={styles.buttonContent}>
            {submitLabel}
          </Button>
          {onDelete ? (
            <Button
              mode="outlined"
              icon="delete-outline"
              textColor={theme.colors.error}
              onPress={onDelete}
              disabled={submitting}
              contentStyle={styles.buttonContent}>
              {deleteLabel}
            </Button>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </Portal.Host>
  );
}

/**
 * Field errors from client checks or a 422 answer. Server messages for fields the
 * form doesn't show are collected into the form-level message instead.
 */
export function useFormErrors(fields: readonly string[]) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  return {
    formError,
    error: (field: string) => fieldErrors[field]?.[0] ?? null,
    /** Shows client-side errors; returns true when there are none. */
    check: (errors: Record<string, string | null | undefined>) => {
      const found: FieldErrors = {};
      for (const [field, message] of Object.entries(errors)) if (message) found[field] = [message];
      setFieldErrors(found);
      setFormError(Object.keys(found).length ? 'Please correct the highlighted fields.' : null);
      return Object.keys(found).length === 0;
    },
    fromServer: (error: unknown) => {
      if (error instanceof ApiError && error.status === 422) {
        setFieldErrors(error.fieldErrors);
        const other = Object.entries(error.fieldErrors)
          .filter(([field]) => !fields.includes(field))
          .map(([, messages]) => messages[0]);
        setFormError(other.length ? other.join('\n') : null);
      } else {
        setFieldErrors({});
        setFormError(errorMessage(error));
      }
    },
    clear: () => {
      setFieldErrors({});
      setFormError(null);
    },
  };
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, gap: 8, paddingBottom: 48 },
  submit: { marginTop: 8 },
  buttonContent: { paddingVertical: 4 },
});
