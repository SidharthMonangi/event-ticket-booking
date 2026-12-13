import { createContext, useContext, useState, type ReactNode } from 'react';
import { apiRequest } from '../api/client';

export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

interface Session {
  token: string;
  user: User;
}

interface AuthState {
  user: User | null;
  token: string | null;
  login(email: string, password: string): Promise<void>;
  logout(): void;
}

export const SESSION_KEY = 'event-booking.session';

/** The stored session, if it is still usable; anything else is cleared so the user signs in again. */
function loadSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw) as Session;
    if (tokenExpiresAt(session.token) > Date.now()) return session;
  } catch {
    // Unreadable session or token: fall through and forget it.
  }
  localStorage.removeItem(SESSION_KEY);
  return null;
}

/**
 * When the JWT expires, in ms. The payload is only read, not verified: the server checks the
 * signature on every request, and this just avoids starting a session that is already dead.
 */
function tokenExpiresAt(token: string): number {
  const payload = token.split('.')[1];
  if (!payload) throw new Error('Not a JWT');
  const { exp } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: unknown };
  if (typeof exp !== 'number') throw new Error('JWT has no exp');
  return exp * 1000;
}

const AuthContext = createContext<AuthState | null>(null);

/** Holds the signed-in session and keeps it in localStorage so a reload stays signed in. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession);

  const login = async (email: string, password: string) => {
    const next = await apiRequest<Session>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    setSession(next);
  };

  const value: AuthState = {
    user: session?.user ?? null,
    token: session?.token ?? null,
    login,
    logout: () => {
      localStorage.removeItem(SESSION_KEY);
      setSession(null);
    },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const state = useContext(AuthContext);
  if (!state) throw new Error('useAuth must be used inside <AuthProvider>');
  return state;
}
