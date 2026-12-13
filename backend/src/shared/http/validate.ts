import type { z } from 'zod';
import { ValidationError, type ValidationIssue } from '../errors.js';

/** Parses a request body with a Zod schema, throwing ValidationError (400) when it does not fit. */
export function parseBody<Schema extends z.ZodType>(schema: Schema, body: unknown): z.output<Schema> {
  return parseWith(schema, body, 'Invalid request body');
}

/** Parses query parameters with a Zod schema, throwing ValidationError (400) when they do not fit. */
export function parseQuery<Schema extends z.ZodType>(schema: Schema, query: unknown): z.output<Schema> {
  return parseWith(schema, query, 'Invalid query parameters');
}

function parseWith<Schema extends z.ZodType>(
  schema: Schema,
  input: unknown,
  message: string,
): z.output<Schema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new ValidationError(message, toValidationIssues(result.error));
  }
  return result.data;
}

function toValidationIssues(error: z.ZodError): ValidationIssue[] {
  return error.issues.flatMap((issue) =>
    // Zod reports all unknown keys in one issue at the parent; split them so each names its field.
    issue.code === 'unrecognized_keys'
      ? issue.keys.map((key) => ({ path: joinPath([...issue.path, key]), message: `Unknown field "${key}"` }))
      : [{ path: joinPath(issue.path), message: issue.message }],
  );
}

function joinPath(path: readonly PropertyKey[]): string {
  return path.map(String).join('.');
}
