import { router } from 'expo-router';
import { useState } from 'react';
import { Button } from 'react-native-paper';

import { AuthScreen } from '@/components/AuthScreen';
import { TextField } from '@/components/fields';
import { useFormErrors } from '@/components/FormLayout';
import { MessageBox, WakingServerNote } from '@/components/states';
import { useAuth } from '@/lib/auth';
import { passwordError } from '@/lib/validation';

const FIELDS = ['name', 'email', 'password', 'password_confirmation'] as const;

export default function RegisterScreen() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const form = useFormErrors(FIELDS);

  const submit = async () => {
    const valid = form.check({
      name: !name.trim() ? 'Enter your name.' : name.trim().length > 100 ? 'Use at most 100 characters.' : null,
      email: email.trim() ? null : 'Enter your email address.',
      password: passwordError(password),
      password_confirmation: confirmation !== password ? 'The passwords do not match.' : null,
    });
    if (!valid) return;
    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password, password_confirmation: confirmation });
    } catch (error) {
      form.fromServer(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen title="Create an account" subtitle="Track accounts, spending, budgets and savings goals.">
      {form.formError ? <MessageBox>{form.formError}</MessageBox> : null}
      <TextField label="Name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" error={form.error('name')} />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        error={form.error('email')}
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        error={form.error('password')}
        helper="At least 12 characters."
      />
      <TextField
        label="Confirm password"
        value={confirmation}
        onChangeText={setConfirmation}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        onSubmitEditing={submit}
        error={form.error('password_confirmation')}
      />
      <Button mode="contained" onPress={submit} loading={submitting} disabled={submitting} contentStyle={{ paddingVertical: 4 }}>
        Create account
      </Button>
      <WakingServerNote active={submitting} />
      <Button onPress={() => router.replace('/login')} disabled={submitting}>
        I already have an account
      </Button>
    </AuthScreen>
  );
}
