import { SignJWT } from 'jose';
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

  describe('tokens it must not trust', () => {
    const key = new TextEncoder().encode(SECRET);
    const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

    function signWithOurSecret(claims: Record<string, unknown>, alg = 'HS256') {
      const jwt = new SignJWT(claims).setProtectedHeader({ alg }).setIssuedAt().setExpirationTime('1h');
      if (typeof claims.sub === 'string') jwt.setSubject(claims.sub);
      return jwt.sign(key);
    }

    it.each([
      ['is not a JWT at all', async () => 'not-a-jwt'],
      [
        'is unsigned (alg "none")',
        async () =>
          `${base64url({ alg: 'none', typ: 'JWT' })}.${base64url({ sub: 'user-123', role: 'ADMIN' })}.`,
      ],
      ['uses an algorithm other than HS256', () => signWithOurSecret({ sub: 'user-123', role: 'USER' }, 'HS512')],
      ['has no subject', () => signWithOurSecret({ role: 'USER' })],
      ['has an unknown role', () => signWithOurSecret({ sub: 'user-123', role: 'SUPERUSER' })],
    ])('rejects a token that %s', async (_case, makeToken) => {
      const token = await makeToken();

      await expect(new JwtTokenService(SECRET).verify(token)).rejects.toBeInstanceOf(
        AuthenticationError,
      );
    });
  });
});
