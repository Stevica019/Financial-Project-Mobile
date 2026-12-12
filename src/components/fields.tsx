import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState, type ComponentProps } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Button, Dialog, HelperText, IconButton, List, Portal, Searchbar, TextInput } from 'react-native-paper';

import { formatDate, parseDate, toDateString } from '@/lib/dates';
import { normalizeAmountInput } from '@/lib/money';
import { useAppTheme } from '@/lib/theme';

/** Paper's own boolean 'error' prop is replaced by a message string. */
type InputProps = Omit<ComponentProps<typeof TextInput>, 'error'>;

interface FieldExtras {
  /** Message from client or server validation, shown under the field. */
  error?: string | null;
  helper?: string;
}

function FieldMessage({ error, helper }: FieldExtras) {
  if (error) {
    return (
      <HelperText type="error" visible accessibilityLiveRegion="polite">
        {error}
      </HelperText>
    );
  }
  return helper ? <HelperText type="info">{helper}</HelperText> : null;
}

export function TextField({ error, helper, style, ...props }: InputProps & FieldExtras) {
  return (
    <View style={style}>
      <TextInput mode="outlined" error={Boolean(error)} {...props} />
      <FieldMessage error={error} helper={helper} />
    </View>
  );
}

/** Decimal-string amount input. Accepts a decimal comma from the keypad and stores a dot. */
export function AmountField({ value, onChangeText, allowNegative, currency, ...props }: Omit<InputProps, 'value' | 'onChangeText'> & FieldExtras & {
  value: string;
  onChangeText: (value: string) => void;
  allowNegative?: boolean;
  currency?: string | null;
}) {
  const keyboardType = allowNegative
    ? Platform.select({ ios: 'numbers-and-punctuation', default: 'numeric' } as const)
    : 'decimal-pad';
  return (
    <TextField
      value={value}
      onChangeText={(text) => onChangeText(normalizeAmountInput(text))}
      keyboardType={keyboardType}
      autoCorrect={false}
      maxLength={16}
      right={currency ? <TextInput.Affix text={currency} /> : undefined}
      {...props}
    />
  );
}

export interface Option<T extends string | number> {
  value: T;
  label: string;
  description?: string;
}

/** A field that opens a list to choose from; searchable for long lists such as timezones. */
export function SelectField<T extends string | number>({
  label,
  value,
  options,
  onChange,
  error,
  helper,
  placeholder = 'Choose…',
  searchable = false,
  disabled = false,
  clearLabel,
}: FieldExtras & {
  label: string;
  value: T | null;
  options: Option<T>[];
  onChange: (value: T | null) => void;
  placeholder?: string;
  searchable?: boolean;
  disabled?: boolean;
  /** When set, the dialog offers this action to clear the choice (e.g. "All accounts"). */
  clearLabel?: string;
}) {
  const theme = useAppTheme();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const selected = options.find((option) => option.value === value);
  const needle = search.trim().toLowerCase();
  const visible = needle
    ? options.filter((option) => option.label.toLowerCase().includes(needle))
    : options;

  const close = () => {
    setOpen(false);
    setSearch('');
  };

  return (
    <View>
      <Pressable
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? clearLabel ?? 'not chosen'}`}
        accessibilityHint="Opens a list of choices"
        accessibilityState={{ disabled }}>
        <View pointerEvents="none">
          <TextInput
            mode="outlined"
            label={label}
            value={selected?.label ?? (value === null && clearLabel ? clearLabel : '')}
            placeholder={placeholder}
            editable={false}
            disabled={disabled}
            error={Boolean(error)}
            right={<TextInput.Icon icon="menu-down" />}
          />
        </View>
      </Pressable>
      <FieldMessage error={error} helper={helper} />
      <Portal>
        <Dialog visible={open} onDismiss={close} style={styles.dialog}>
          <Dialog.Title>{label}</Dialog.Title>
          {searchable ? (
            <Searchbar
              placeholder="Search"
              value={search}
              onChangeText={setSearch}
              style={styles.search}
              autoCorrect={false}
              autoCapitalize="none"
            />
          ) : null}
          <Dialog.ScrollArea style={styles.scrollArea}>
            <FlatList
              data={visible}
              keyExtractor={(option) => String(option.value)}
              keyboardShouldPersistTaps="handled"
              initialNumToRender={20}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <List.Item
                    title={item.label}
                    description={item.description}
                    onPress={() => {
                      onChange(item.value);
                      close();
                    }}
                    accessibilityState={{ selected: isSelected }}
                    right={(props) => (isSelected ? <List.Icon {...props} icon="check" color={theme.colors.primary} /> : null)}
                  />
                );
              }}
              ListEmptyComponent={<List.Item title="No matches" disabled />}
            />
          </Dialog.ScrollArea>
          <Dialog.Actions>
            {clearLabel ? (
              <Button
                onPress={() => {
                  onChange(null);
                  close();
                }}>
                {clearLabel}
              </Button>
            ) : null}
            <Button onPress={close}>Cancel</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

/** Calendar date field (YYYY-MM-DD). Uses the system date picker. */
export function DateField({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  error,
  helper,
  clearable = false,
  disabled = false,
}: FieldExtras & {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  minimumDate?: string | null;
  maximumDate?: string | null;
  clearable?: boolean;
  disabled?: boolean;
}) {
  const [iosDraft, setIosDraft] = useState<Date | null>(null);
  const min = minimumDate ? parseDate(minimumDate) : undefined;
  const max = maximumDate ? parseDate(maximumDate) : undefined;

  const initial = () => {
    if (value) return parseDate(value);
    const now = new Date();
    if (max && now > max) return max;
    if (min && now < min) return min;
    return now;
  };

  const open = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: initial(),
        mode: 'date',
        minimumDate: min,
        maximumDate: max,
        onValueChange: (_event, date) => onChange(toDateString(date)),
      });
    } else {
      setIosDraft(initial());
    }
  };

  return (
    <View>
      <View style={styles.dateRow}>
        <Pressable
          style={styles.flex}
          onPress={open}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ? formatDate(value) : 'not set'}`}
          accessibilityHint="Opens a date picker"
          accessibilityState={{ disabled }}>
          <View pointerEvents="none">
            <TextInput
              mode="outlined"
              label={label}
              value={value ? formatDate(value) : ''}
              placeholder="Choose a date"
              editable={false}
              disabled={disabled}
              error={Boolean(error)}
              right={<TextInput.Icon icon="calendar" />}
            />
          </View>
        </Pressable>
        {clearable && value && !disabled ? (
          <IconButton icon="close" accessibilityLabel={`Clear ${label}`} onPress={() => onChange(null)} />
        ) : null}
      </View>
      <FieldMessage error={error} helper={helper} />
      {Platform.OS === 'ios' ? (
        <Portal>
          <Dialog visible={iosDraft !== null} onDismiss={() => setIosDraft(null)}>
            <Dialog.Title>{label}</Dialog.Title>
            <Dialog.Content>
              {iosDraft ? (
                <DateTimePicker
                  value={iosDraft}
                  mode="date"
                  display="inline"
                  minimumDate={min}
                  maximumDate={max}
                  onValueChange={(_event, date) => setIosDraft(date)}
                />
              ) : null}
            </Dialog.Content>
            <Dialog.Actions>
              <Button onPress={() => setIosDraft(null)}>Cancel</Button>
              <Button
                onPress={() => {
                  if (iosDraft) onChange(toDateString(iosDraft));
                  setIosDraft(null);
                }}>
                Done
              </Button>
            </Dialog.Actions>
          </Dialog>
        </Portal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dialog: { maxHeight: '85%' },
  search: { marginHorizontal: 16, marginBottom: 8 },
  scrollArea: { paddingHorizontal: 0, maxHeight: 420 },
  dateRow: { flexDirection: 'row', alignItems: 'center' },
  flex: { flex: 1 },
});
