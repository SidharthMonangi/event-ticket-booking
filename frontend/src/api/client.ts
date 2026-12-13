export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
}

export async function apiRequest<T = unknown>(_path: string, _options: RequestOptions = {}): Promise<T> {
  throw new Error('Not implemented');
}
