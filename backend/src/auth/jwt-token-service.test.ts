import { describe, expect, it } from 'vitest';
import { AuthenticationError } from '../shared/errors.js';
import { JwtTokenService } from './jwt-token-service.js';

const SECRET = 'unit-test-secret-of-at-least-32-characters';

describe('JwtTokenService.verify', () => {
  it('returns the user id and role of a token it issued', async () => {
    const tokens = new JwtTokenService(SECRET);
    const token = await tokens.issue({ id: 'user-123', role: 'ADMIN' });

    await expect(tokens.verify(token)).resolves.toEqual({ userId: 'user-123', role: 'ADMIN' });
  });

  it('rejects a token signed with a different secret with AuthenticationError', async () => {
    const forger = new JwtTokenService('some-other-secret-of-at-least-32-chars');
    const forged = await forger.issue({ id: 'user-123', role: 'ADMIN' });

    const attempt = new JwtTokenService(SECRET).verify(forged);

    await expect(attempt).rejects.toBeInstanceOf(AuthenticationError);
    await expect(attempt).rejects.toThrow('Invalid or expired token');
  });
});
