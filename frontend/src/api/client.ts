export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
}

/** One invalid field, as the backend reports it: `path` is the field name, e.g. "email". */
export interface FieldIssue {
  path: string;
  message: string;
}

/** A failed API call. Branch on `code` (VALIDATION_ERROR, CONFLICT, ...), never on message text. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: FieldIssue[];

  constructor(status: number, code: string, message: string, details: FieldIssue[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * A message fit to show the user for anything a call might throw. Field details are more useful
 * than the generic "Invalid request body", so they win when present.
 */
export function errorMessage(caught: unknown): string {
  if (!(caught instanceof ApiError)) return 'Something went wrong. Please try again.';
  return caught.details.length > 0 ? caught.details.map((issue) => issue.message).join(' ') : caught.message;
}

/** Calls the backend's JSON API. Paths are relative (/api/...); see the Vite dev proxy. */
export async function apiRequest<T = unknown>(
  path: string,
  { method = 'GET', body, token }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection and try again.');
  }

  if (!response.ok) throw await toApiError(response);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Reads the backend's { error: { code, message, details } }, or falls back to a generic error. */
async function toApiError(response: Response): Promise<ApiError> {
  const payload: unknown = await response.json().catch(() => null);
  if (isErrorBody(payload)) {
    const { code, message, details = [] } = payload.error;
    return new ApiError(response.status, code, message, details);
  }
  return new ApiError(response.status, 'UNKNOWN_ERROR', 'Something went wrong. Please try again.');
}

function isErrorBody(
  value: unknown,
): value is { error: { code: string; message: string; details?: FieldIssue[] } } {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false;
  const { error } = value;
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string' &&
    'message' in error &&
    typeof error.message === 'string'
  );
}
