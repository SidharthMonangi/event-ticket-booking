export type Role = 'USER' | 'ADMIN';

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

/** Fields the caller supplies when persisting a user; the store assigns id and createdAt. */
export type NewUser = Omit<User, 'id' | 'createdAt'>;
