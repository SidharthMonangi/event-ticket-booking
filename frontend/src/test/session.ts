import { SESSION_KEY, type Role, type User } from '../auth/auth-context';

/** A JWT-shaped token whose payload expires at `exp` (seconds). Its signature is never checked client-side. */
export function tokenExpiringAt(exp: number, role: Role = 'USER'): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, '');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: 'u1', role, exp })}.signature`;
}

export const userNamed = (name: string, role: Role = 'USER'): User => ({
  id: role === 'ADMIN' ? 'admin-1' : 'u1',
  name,
  email: `${name.toLowerCase()}@example.com`,
  role,
  createdAt: '2026-12-01T10:00:00.000Z',
});

/** Stores a valid session, as if the user had logged in before this page load. */
export function signInAs(role: Role = 'USER', name = role === 'ADMIN' ? 'Ada' : 'Alice'): User {
  const user = userNamed(name, role);
  const token = tokenExpiringAt(Math.floor(Date.now() / 1000) + 3600, role);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ token, user }));
  return user;
}
