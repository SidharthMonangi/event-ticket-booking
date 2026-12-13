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

function loadSession(): Session | null {
  const raw = localStorage.getItem(SESSION_KEY);
  return raw ? (JSON.parse(raw) as Session) : null;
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
    logout: () => {},
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const state = useContext(AuthContext);
  if (!state) throw new Error('useAuth must be used inside <AuthProvider>');
  return state;
}
