export type Role = 'USER' | 'ADMIN';

export function isRole(value: unknown): value is Role {
  return value === 'USER' || value === 'ADMIN';
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: Date;
}

/** What the API may expose about a user: everything except the password hash. */
export type PublicUser = Omit<User, 'passwordHash'>;

/** Emails are case-insensitive: register and login must normalise them the same way. */
export function normalizeEmail(email: string): string {
  return email.toLowerCase();
}

/** The one place a user is stripped of its password hash before leaving the service layer. */
export function toPublicUser({ passwordHash: _passwordHash, ...publicUser }: User): PublicUser {
  return publicUser;
}

/** Fields the caller supplies when persisting a user; the store assigns id and createdAt. */
export type NewUser = Omit<User, 'id' | 'createdAt'>;
