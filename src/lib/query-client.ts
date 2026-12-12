import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

import { ApiError } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      // Retry only connection problems and server errors, never 4xx answers. A timeout
      // already waited 90 seconds; retrying it would keep the spinner up for minutes.
      retry: (failureCount, error) =>
        failureCount < 2 &&
        error instanceof ApiError &&
        !error.timedOut &&
        (error.status === 0 || error.status >= 500),
    },
    mutations: { retry: false },
  },
});

// Refetch active queries when the app returns to the foreground.
if (Platform.OS !== 'web') {
  focusManager.setEventListener((setFocused) => {
    const subscription = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
    return () => subscription.remove();
  });
}
