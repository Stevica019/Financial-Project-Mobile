import { Stack } from 'expo-router';

const form = { presentation: 'modal' } as const;

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="account/[id]" options={{ title: 'Account' }} />
      <Stack.Screen name="categories" options={{ title: 'Categories' }} />
      <Stack.Screen name="recurring" options={{ title: 'Recurring rules' }} />
      <Stack.Screen name="goals" options={{ title: 'Savings goals' }} />
      <Stack.Screen name="reports" options={{ title: 'Reports' }} />
      <Stack.Screen name="csv" options={{ title: 'Import & export' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      <Stack.Screen name="transaction-form" options={{ ...form, title: 'Entry' }} />
      <Stack.Screen name="transfer-form" options={{ ...form, title: 'Transfer' }} />
      <Stack.Screen name="account-form" options={{ ...form, title: 'Account' }} />
      <Stack.Screen name="category-form" options={{ ...form, title: 'Category' }} />
      <Stack.Screen name="budget-form" options={{ ...form, title: 'Budget' }} />
      <Stack.Screen name="recurring-form" options={{ ...form, title: 'Recurring rule' }} />
      <Stack.Screen name="goal-form" options={{ ...form, title: 'Savings goal' }} />
    </Stack>
  );
}
