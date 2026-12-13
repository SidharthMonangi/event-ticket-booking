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

  describe('expiry', () => {
    const issuedAt = new Date('2027-03-01T10:00:00Z');
    const at = (iso: string) => () => new Date(iso);

    async function tokenIssuedAt10() {
      return new JwtTokenService(SECRET, () => issuedAt).issue({ id: 'user-123', role: 'USER' });
    }

    it('accepts a token just before its one-hour lifetime ends', async () => {
      const token = await tokenIssuedAt10();

      const verifier = new JwtTokenService(SECRET, at('2027-03-01T10:59:59Z'));

      await expect(verifier.verify(token)).resolves.toEqual({ userId: 'user-123', role: 'USER' });
    });

    it('rejects a token once its one-hour lifetime has passed', async () => {
      const token = await tokenIssuedAt10();

      const verifier = new JwtTokenService(SECRET, at('2027-03-01T11:00:01Z'));

      await expect(verifier.verify(token)).rejects.toBeInstanceOf(AuthenticationError);
    });
  });
});
