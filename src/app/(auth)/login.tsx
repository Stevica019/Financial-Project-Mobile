import { router } from 'expo-router';
import { useState } from 'react';
import { Button, TextInput } from 'react-native-paper';

import { AuthScreen } from '@/components/AuthScreen';
import { TextField } from '@/components/fields';
import { useFormErrors } from '@/components/FormLayout';
import { MessageBox, WakingServerNote } from '@/components/states';
import { useAuth } from '@/lib/auth';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const form = useFormErrors(['email', 'password']);

  const submit = async () => {
    const valid = form.check({
      email: email.trim() ? null : 'Enter your email address.',
      password: password ? null : 'Enter your password.',
    });
    if (!valid) return;
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
    } catch (error) {
      form.fromServer(error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthScreen title="Sign in" subtitle="Welcome back. Sign in to see your accounts and budgets.">
      {form.formError && !form.error('email') && !form.error('password') ? <MessageBox>{form.formError}</MessageBox> : null}
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="username"
        returnKeyType="next"
        error={form.error('email')}
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry={!showPassword}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
        error={form.error('password')}
        right={
          <TextInput.Icon
            icon={showPassword ? 'eye-off' : 'eye'}
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            onPress={() => setShowPassword((value) => !value)}
          />
        }
      />
      <Button mode="contained" onPress={submit} loading={submitting} disabled={submitting} contentStyle={{ paddingVertical: 4 }}>
        Sign in
      </Button>
      <WakingServerNote active={submitting} />
      <Button onPress={() => router.replace('/register')} disabled={submitting}>
        Create an account
      </Button>
    </AuthScreen>
  );
}
