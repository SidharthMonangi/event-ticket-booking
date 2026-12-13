/** Hashing port, so services are unit-testable without paying bcrypt's deliberate slowness. */
export interface PasswordHasher {
  hash(plainPassword: string): Promise<string>;
  verify(plainPassword: string, passwordHash: string): Promise<boolean>;
}
