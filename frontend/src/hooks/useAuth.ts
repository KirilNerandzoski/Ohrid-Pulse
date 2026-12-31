import { useCallback, useEffect, useState } from 'react';
import {
  ApiError,
  fetchCurrentUser,
  getStoredAuthToken,
  loginAccount,
  registerAccount,
  setStoredAuthToken,
} from '../api/client';
import type { LoginPayload, RegisterPayload, User, UserRole } from '../types';

const AUTH_USER_KEY = 'ohrid-pulse:auth-user';
const LOCAL_ACCOUNTS_KEY = 'ohrid-pulse:local-preview-accounts';

// Matches backend SuperAdminSeeder defaults so offline preview mode mirrors production RBAC
const DEFAULT_SUPERADMIN_EMAIL = 'admin@ohridpulse.mk';
const DEFAULT_SUPERADMIN_PASSWORD = 'OhridAdmin!2026';
const DEFAULT_SUPERADMIN_NAME = 'Ohrid Super Admin';

interface LocalStoredAccount {
  id: number;
  displayName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  createdAt: string;
}

function normalizeStoredUser(raw: unknown): User | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<User>;
  if (typeof parsed.id === 'number' && typeof parsed.email === 'string') {
    return {
      id: parsed.id,
      displayName: parsed.displayName ?? parsed.email,
      email: parsed.email,
      role: parsed.role === 'SuperAdmin' ? 'SuperAdmin' : 'Resident',
      createdAt: parsed.createdAt ?? new Date().toISOString(),
    };
  }
  return null;
}

function readStoredUser(): User | null {
  try {
    const raw = window.localStorage.getItem(AUTH_USER_KEY);
    if (!raw) return null;
    return normalizeStoredUser(JSON.parse(raw));
  } catch {
    return null;
  }
}

function writeStoredUser(user: User | null): void {
  try {
    if (user) {
      window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(AUTH_USER_KEY);
    }
  } catch {
    // Ignore storage write errors
  }
}

function readLocalAccounts(): LocalStoredAccount[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((acc: Partial<LocalStoredAccount>) => ({
      id: acc.id ?? Date.now(),
      displayName: acc.displayName ?? '',
      email: (acc.email ?? '').toLowerCase(),
      passwordHash: acc.passwordHash ?? '',
      role: acc.role === 'SuperAdmin' ? 'SuperAdmin' : 'Resident',
      createdAt: acc.createdAt ?? new Date().toISOString(),
    }));
  } catch {
    return [];
  }
}

function writeLocalAccounts(accounts: LocalStoredAccount[]): void {
  try {
    window.localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore quota failures
  }
}

async function hashLocalPassword(email: string, password: string): Promise<string> {
  const input = `ohrid-pulse-local:${email.toLowerCase()}:${password}`;
  if (window.crypto?.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return btoa(unescape(encodeURIComponent(input)));
}

async function ensureLocalSuperAdmin(accounts: LocalStoredAccount[]): Promise<LocalStoredAccount[]> {
  const existing = accounts.find((acc) => acc.email === DEFAULT_SUPERADMIN_EMAIL);
  if (existing) {
    if (existing.role !== 'SuperAdmin') {
      const updated = accounts.map((acc) =>
        acc.email === DEFAULT_SUPERADMIN_EMAIL
          ? { ...acc, role: 'SuperAdmin' as const }
          : acc,
      );
      writeLocalAccounts(updated);
      return updated;
    }
    return accounts;
  }

  const passwordHash = await hashLocalPassword(
    DEFAULT_SUPERADMIN_EMAIL,
    DEFAULT_SUPERADMIN_PASSWORD,
  );
  const seeded: LocalStoredAccount = {
    id: 1,
    displayName: DEFAULT_SUPERADMIN_NAME,
    email: DEFAULT_SUPERADMIN_EMAIL,
    passwordHash,
    role: 'SuperAdmin',
    createdAt: new Date().toISOString(),
  };
  const next = [seeded, ...accounts];
  writeLocalAccounts(next);
  return next;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(() => {
    const token = getStoredAuthToken();
    return token ? readStoredUser() : null;
  });
  const [initializing, setInitializing] = useState(true);
  const [isLocalSession, setIsLocalSession] = useState<boolean>(() => {
    const token = getStoredAuthToken();
    return Boolean(token && token.startsWith('local-preview:'));
  });

  useEffect(() => {
    const token = getStoredAuthToken();
    if (!token) {
      setInitializing(false);
      return;
    }

    if (token.startsWith('local-preview:')) {
      setUser(readStoredUser());
      setIsLocalSession(true);
      setInitializing(false);
      return;
    }

    const controller = new AbortController();
    fetchCurrentUser(controller.signal)
      .then((profile) => {
        setUser(profile);
        writeStoredUser(profile);
        setIsLocalSession(false);
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        if (err instanceof ApiError && err.status === 401) {
          setStoredAuthToken(null);
          writeStoredUser(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setInitializing(false);
        }
      });

    return () => controller.abort();
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<User> => {
    const normalizedEmail = payload.email.trim().toLowerCase();
    const displayName = payload.displayName.trim();

    try {
      const response = await registerAccount({
        displayName,
        email: normalizedEmail,
        password: payload.password,
      });
      setStoredAuthToken(response.token);
      writeStoredUser(response.user);
      setUser(response.user);
      setIsLocalSession(false);
      return response.user;
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }

      // Offline/preview fallback (always registers as Resident; SuperAdmin is pre-seeded)
      const accounts = await ensureLocalSuperAdmin(readLocalAccounts());
      if (accounts.some((acc) => acc.email === normalizedEmail)) {
        throw new Error('An account with this email address already exists.');
      }
      const passwordHash = await hashLocalPassword(normalizedEmail, payload.password);
      const newAccount: LocalStoredAccount = {
        id: Date.now(),
        displayName,
        email: normalizedEmail,
        passwordHash,
        role: 'Resident',
        createdAt: new Date().toISOString(),
      };
      writeLocalAccounts([...accounts, newAccount]);

      const localUser: User = {
        id: newAccount.id,
        displayName: newAccount.displayName,
        email: newAccount.email,
        role: 'Resident',
        createdAt: newAccount.createdAt,
      };
      setStoredAuthToken(`local-preview:${localUser.id}`);
      writeStoredUser(localUser);
      setUser(localUser);
      setIsLocalSession(true);
      return localUser;
    }
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<User> => {
    const normalizedEmail = payload.email.trim().toLowerCase();

    try {
      const response = await loginAccount({
        email: normalizedEmail,
        password: payload.password,
      });
      setStoredAuthToken(response.token);
      writeStoredUser(response.user);
      setUser(response.user);
      setIsLocalSession(false);
      return response.user;
    } catch (err) {
      if (err instanceof ApiError) {
        throw err;
      }

      // Offline/preview fallback with seeded SuperAdmin
      const accounts = await ensureLocalSuperAdmin(readLocalAccounts());
      const match = accounts.find((acc) => acc.email === normalizedEmail);
      const expectedHash = await hashLocalPassword(normalizedEmail, payload.password);
      if (!match || match.passwordHash !== expectedHash) {
        throw new Error('Invalid email or password.');
      }

      const localUser: User = {
        id: match.id,
        displayName: match.displayName,
        email: match.email,
        role: match.role,
        createdAt: match.createdAt,
      };
      setStoredAuthToken(`local-preview:${localUser.id}`);
      writeStoredUser(localUser);
      setUser(localUser);
      setIsLocalSession(true);
      return localUser;
    }
  }, []);

  const logout = useCallback(() => {
    setStoredAuthToken(null);
    writeStoredUser(null);
    setUser(null);
    setIsLocalSession(false);
  }, []);

  return {
    user,
    isAuthenticated: Boolean(user),
    isSuperAdmin: user?.role === 'SuperAdmin',
    initializing,
    isLocalSession,
    register,
    login,
    logout,
  };
}
