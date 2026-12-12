import { useQueryClient } from '@tanstack/react-query';
import { getCalendars } from 'expo-localization';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip } from 'react-native-paper';

import { api } from '@/lib/api';
import { todayIn } from '@/lib/dates';
import { useFinanceMutation } from '@/lib/queries';
import type { Settings, User } from '@/lib/types';

import { SelectField } from './fields';
import { useFormErrors } from './FormLayout';
import { MessageBox } from './states';

function phoneTimezone(): string | null {
  try {
    return getCalendars()[0]?.timeZone ?? null;
  } catch {
    return null;
  }
}

/**
 * Currency and timezone. The currency must be chosen explicitly; the phone's timezone
 * is only offered as a suggestion that the user confirms by saving.
 */
export function SettingsForm({ settings, submitLabel = 'Save settings', onSaved }: {
  settings: Settings;
  submitLabel?: string;
  onSaved?: () => void;
}) {
  const queryClient = useQueryClient();
  const suggestion = phoneTimezone();
  const suggestionKnown = suggestion !== null && settings.timezones.includes(suggestion);
  const [currency, setCurrency] = useState<string | null>(settings.user.currency);
  const [timezone, setTimezone] = useState<string | null>(
    settings.user.timezone ?? (suggestionKnown ? suggestion : null),
  );
  const [saved, setSaved] = useState(false);
  const form = useFormErrors(['currency', 'timezone']);
  const locked = settings.user.currency_locked;

  const mutation = useFinanceMutation({
    mutationFn: (body: { currency: string; timezone: string }) => api.put<User>('/settings', body),
    onSuccess: (user) => {
      queryClient.setQueryData<Settings>(['settings'], (old) =>
        old ? { ...old, user, today: todayIn(user.timezone) } : old,
      );
      setSaved(true);
      onSaved?.();
    },
  });

  const submit = () => {
    setSaved(false);
    const valid = form.check({
      currency: currency ? null : 'Choose your currency.',
      timezone: timezone ? null : 'Choose your timezone.',
    });
    if (!valid || !currency || !timezone) return;
    mutation.mutate({ currency, timezone }, { onError: form.fromServer });
  };

  const timezoneHelper = !settings.user.timezone && timezone === suggestion
    ? "Suggested from your phone. Save to confirm it."
    : "Used for 'today' and month boundaries.";

  return (
    <View style={styles.container}>
      {form.formError ? <MessageBox>{form.formError}</MessageBox> : null}
      {saved ? <MessageBox tone="success">Settings saved.</MessageBox> : null}
      <SelectField
        label="Currency"
        value={currency}
        options={settings.currencies.map((code) => ({ value: code, label: code }))}
        onChange={setCurrency}
        disabled={locked}
        error={form.error('currency')}
        helper={
          locked
            ? 'Locked: the currency cannot change after your first account is created.'
            : 'All accounts share this currency. It locks when you create your first account.'
        }
      />
      <SelectField
        label="Timezone"
        value={timezone}
        options={settings.timezones.map((zone) => ({ value: zone, label: zone.replace(/_/g, ' ') }))}
        onChange={setTimezone}
        searchable
        error={form.error('timezone')}
        helper={timezoneHelper}
      />
      {suggestionKnown && suggestion !== timezone ? (
        <Chip icon="cellphone" onPress={() => setTimezone(suggestion)} style={styles.chip} accessibilityHint="Fills in the timezone your phone uses">
          Use phone timezone: {suggestion.replace(/_/g, ' ')}
        </Chip>
      ) : null}
      <Button mode="contained" onPress={submit} loading={mutation.isPending} disabled={mutation.isPending} style={styles.submit}>
        {submitLabel}
      </Button>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  chip: { alignSelf: 'flex-start' },
  submit: { marginTop: 8 },
});
