import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type { LoginRequest, RegisterRequest, User } from '../types';
import {
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_USER_STORAGE_KEY,
  UNAUTHORIZED_EVENT,
  authService,
} from '../services';
import { isTokenExpired, normalizeRole } from '../utils/authHelpers';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isInitializing: boolean;
  login: (credentials: LoginRequest) => Promise<User>;
  register: (
    payload: RegisterRequest
  ) => Promise<{ autoLoggedIn: boolean; user?: User; message?: string }>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readStoredSession(): { token: string | null; user: User | null } {
  try {
    const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    const rawUser = localStorage.getItem(AUTH_USER_STORAGE_KEY);
    if (!token || !rawUser) {
      return { token: null, user: null };
    }
    if (isTokenExpired(token)) {
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      return { token: null, user: null };
    }
    const parsedUser = JSON.parse(rawUser) as User;
    if (!parsedUser || !parsedUser.email) {
      return { token: null, user: null };
    }
    return {
      token,
      user: {
        ...parsedUser,
        role: normalizeRole(parsedUser.role),
      },
    };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const session = readStoredSession();
    setToken(session.token);
    setUser(session.user);
    setIsInitializing(false);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      logout();
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [logout]);

  const persistSession = useCallback((nextToken: string, nextUser: User) => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, nextToken);
    localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (credentials: LoginRequest): Promise<User> => {
      const result = await authService.login(credentials);
      persistSession(result.token, result.user);
      return result.user;
    },
    [persistSession]
  );

  const register = useCallback(
    async (
      payload: RegisterRequest
    ): Promise<{ autoLoggedIn: boolean; user?: User; message?: string }> => {
      const result = await authService.register(payload);
      if ('registeredOnly' in result) {
        return { autoLoggedIn: false, message: result.message };
      }
      persistSession(result.token, result.user);
      return { autoLoggedIn: true, user: result.user };
    },
    [persistSession]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'ADMIN',
      isInitializing,
      login,
      register,
      logout,
    }),
    [user, token, isInitializing, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
