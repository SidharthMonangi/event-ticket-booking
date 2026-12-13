import { Prisma } from '../../generated/prisma/client.js';

/** Prisma's error code for a unique-constraint violation. */
const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';
/** Prisma's error code for a foreign-key violation, e.g. deleting a row others still reference. */
const FOREIGN_KEY_VIOLATION = 'P2003';

/** True when a write failed because a unique index already holds the value. */
export function isUniqueConstraintViolation(error: unknown): boolean {
  return hasPrismaCode(error, UNIQUE_CONSTRAINT_VIOLATION);
}

/** True when a write failed because a foreign key forbids it. */
export function isForeignKeyViolation(error: unknown): boolean {
  return hasPrismaCode(error, FOREIGN_KEY_VIOLATION);
}

function hasPrismaCode(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}
