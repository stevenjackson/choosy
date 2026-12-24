import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetAccessKeyCache, verifyAccessJwt } from './access';

const TEAM = 'testteam.cloudflareaccess.com';
const AUD = 'test-aud-tag';

const b64url = (input: string | ArrayBuffer): string => {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

async function makeKeyPair(kid: string) {
  const pair = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256'
    },
    true,
    ['sign', 'verify']
  );
  const jwk = await crypto.subtle.exportKey('jwk', pair.publicKey);
  return { privateKey: pair.privateKey, jwk: { ...jwk, kid } };
}

async function signToken(
  privateKey: CryptoKey,
  kid: string,
  claims: Record<string, unknown>,
  alg = 'RS256'
): Promise<string> {
  const header = b64url(JSON.stringify({ alg, kid }));
  const payload = b64url(JSON.stringify(claims));
  const sig = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    privateKey,
    new TextEncoder().encode(`${header}.${payload}`)
  );
  return `${header}.${payload}.${b64url(sig)}`;
}

const validClaims = (overrides: Record<string, unknown> = {}) => ({
  iss: `https://${TEAM}`,
  aud: [AUD],
  exp: Math.floor(Date.now() / 1000) + 600,
  email: 'family@example.com',
  sub: 'user-123',
  ...overrides
});

describe('verifyAccessJwt', () => {
  let privateKey: CryptoKey;
  let jwk: JsonWebKey & { kid?: string };

  beforeEach(async () => {
    resetAccessKeyCache();
    const pair = await makeKeyPair('key-1');
    privateKey = pair.privateKey;
    jwk = pair.jwk;
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(JSON.stringify({ keys: [jwk] }), { status: 200 })))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const config = { teamDomain: TEAM, aud: AUD };

  it('returns the email for a valid token', async () => {
    const token = await signToken(privateKey, 'key-1', validClaims());
    await expect(verifyAccessJwt(token, config)).resolves.toEqual({
      email: 'family@example.com',
      sub: 'user-123'
    });
  });

  it('takes the name from a custom claim', async () => {
    const token = await signToken(privateKey, 'key-1', validClaims({ custom: { name: 'Sam' } }));
    await expect(verifyAccessJwt(token, config)).resolves.toMatchObject({ name: 'Sam' });
  });

  it('falls back to get-identity for the name', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        Promise.resolve(Response.json(url.endsWith('/certs') ? { keys: [jwk] } : { name: 'Sam' }))
      )
    );
    const token = await signToken(privateKey, 'key-1', validClaims());
    await expect(verifyAccessJwt(token, config)).resolves.toMatchObject({ name: 'Sam' });
  });

  it('accepts a string audience', async () => {
    const token = await signToken(privateKey, 'key-1', validClaims({ aud: AUD }));
    await expect(verifyAccessJwt(token, config)).resolves.toMatchObject({
      email: 'family@example.com'
    });
  });

  it('rejects a bad signature', async () => {
    const token = await signToken(privateKey, 'key-1', validClaims());
    const [h, , sig] = token.split('.');
    const tamperedPayload = b64url(JSON.stringify(validClaims({ email: 'intruder@example.com' })));
    const forged = `${h}.${tamperedPayload}.${sig}`;
    await expect(verifyAccessJwt(forged, config)).rejects.toThrow('signature invalid');
  });

  it('rejects the wrong issuer', async () => {
    const token = await signToken(
      privateKey,
      'key-1',
      validClaims({ iss: 'https://evil.example.com' })
    );
    await expect(verifyAccessJwt(token, config)).rejects.toThrow('issuer');
  });

  it('rejects the wrong audience', async () => {
    const token = await signToken(privateKey, 'key-1', validClaims({ aud: ['other-app'] }));
    await expect(verifyAccessJwt(token, config)).rejects.toThrow('audience');
  });

  it('rejects an expired token', async () => {
    const token = await signToken(
      privateKey,
      'key-1',
      validClaims({ exp: Math.floor(Date.now() / 1000) - 10 })
    );
    await expect(verifyAccessJwt(token, config)).rejects.toThrow('expired');
  });

  it('rejects a token with no email', async () => {
    const claims = validClaims();
    delete (claims as Record<string, unknown>).email;
    const token = await signToken(privateKey, 'key-1', claims);
    await expect(verifyAccessJwt(token, config)).rejects.toThrow('no email');
  });

  it('rejects non-RS256 algorithms', async () => {
    const token = await signToken(privateKey, 'key-1', validClaims(), 'HS256');
    await expect(verifyAccessJwt(token, config)).rejects.toThrow('algorithm');
  });

  it('rejects an unknown key id', async () => {
    const token = await signToken(privateKey, 'other-kid', validClaims());
    await expect(verifyAccessJwt(token, config)).rejects.toThrow('Unknown Access signing key');
  });

  it('rejects malformed tokens', async () => {
    await expect(verifyAccessJwt('not-a-jwt', config)).rejects.toThrow('Malformed');
  });
});
