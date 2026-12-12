import { useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { api, setAuthToken, setUnauthorizedHandler } from './api';
import type { AuthResponse } from './types';

/**
 * Token session. The backend issues a Sanctum personal access token on login/register;
 * it is kept in the device's secure storage and sent as a Bearer token.
 */

const TOKEN_KEY = 'finance.auth-token';

type Status = 'restoring' | 'signedOut' | 'signedIn';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
}

interface AuthContextValue {
  status: Status;
  signIn: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const deviceName = () => `${Constants.deviceName ?? 'Phone'} (${Platform.OS})`.slice(0, 100);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>('restoring');

  const endSession = async () => {
    setAuthToken(null);
    setStatus('signedOut');
    queryClient.clear();
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
  };

  // Any 401 answer means the token is gone: return to the login screen.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void endSession();
    });
    return () => setUnauthorizedHandler(null);
  });

  // Restore the session on launch. The first API call confirms the token is still valid.
  useEffect(() => {
    SecureStore.getItemAsync(TOKEN_KEY)
      .then((token) => {
        setAuthToken(token);
        setStatus(token ? 'signedIn' : 'signedOut');
      })
      .catch(() => setStatus('signedOut'));
  }, []);

  const startSession = async ({ token }: AuthResponse) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    queryClient.clear();
    setAuthToken(token);
    setStatus('signedIn');
  };

  const value: AuthContextValue = {
    status,
    signIn: async (email, password) => {
      await startSession(await api.post<AuthResponse>('/mobile/login', { email, password, device_name: deviceName() }));
    },
    register: async (input) => {
      await startSession(await api.post<AuthResponse>('/mobile/register', { ...input, device_name: deviceName() }));
    },
    signOut: async () => {
      // Delete the token on the server; sign out locally even if that fails.
      await api.post('/mobile/logout').catch(() => undefined);
      await endSession();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
