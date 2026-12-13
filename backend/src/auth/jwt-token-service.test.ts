import { describe, expect, it } from 'vitest';
import { JwtTokenService } from './jwt-token-service.js';

const SECRET = 'unit-test-secret-of-at-least-32-characters';

describe('JwtTokenService.verify', () => {
  it('returns the user id and role of a token it issued', async () => {
    const tokens = new JwtTokenService(SECRET);
    const token = await tokens.issue({ id: 'user-123', role: 'ADMIN' });

    await expect(tokens.verify(token)).resolves.toEqual({ userId: 'user-123', role: 'ADMIN' });
  });
});
