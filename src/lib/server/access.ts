// Verifies the Cf-Access-Jwt-Assertion header that Cloudflare Access adds to
// every request it lets through. Checks signature, issuer, audience and expiry.
// Never trust a plain email header.

type Jwk = JsonWebKey & { kid?: string };

export type AccessIdentity = {
  email: string;
  sub: string;
  name?: string;
};

export type AccessConfig = {
  teamDomain: string;
  aud: string;
};

const KEY_TTL_MS = 60 * 60 * 1000;
const keyCache = new Map<string, { at: number; keys: Jwk[] }>();

/** Forget cached signing keys. For tests. */
export const resetAccessKeyCache = (): void => keyCache.clear();

const base64UrlToBytes = (value: string): Uint8Array<ArrayBuffer> => {
  const padded = value
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

const decodeJson = <T>(segment: string): T =>
  JSON.parse(new TextDecoder().decode(base64UrlToBytes(segment))) as T;

async function fetchKeys(teamDomain: string): Promise<Jwk[]> {
  const cached = keyCache.get(teamDomain);
  if (cached && Date.now() - cached.at < KEY_TTL_MS) return cached.keys;

  const res = await fetch(`https://${teamDomain}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error(`Could not load Access signing keys: ${res.status}`);
  const body: { keys: Jwk[] } = await res.json();
  keyCache.set(teamDomain, { at: Date.now(), keys: body.keys });
  return body.keys;
}

// The built-in Google provider leaves the name out of the JWT, so ask Access.
// A missing name must not block sign-in.
async function fetchName(token: string, teamDomain: string): Promise<string | undefined> {
  try {
    const res = await fetch(`https://${teamDomain}/cdn-cgi/access/get-identity`, {
      headers: { cookie: `CF_Authorization=${token}` }
    });
    if (!res.ok) {
      console.warn(`Could not load Access identity: ${res.status}`);
      return undefined;
    }
    const identity: { name?: string } = await res.json();
    return identity.name;
  } catch (cause) {
    console.warn('Could not load Access identity', cause);
    return undefined;
  }
}

export async function verifyAccessJwt(
  token: string,
  config: AccessConfig
): Promise<AccessIdentity> {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed Access token');
  const [headerSeg, payloadSeg, signatureSeg] = parts;

  const header = decodeJson<{ alg?: string; kid?: string }>(headerSeg);
  if (header.alg !== 'RS256') throw new Error('Unexpected Access token algorithm');

  const keys = await fetchKeys(config.teamDomain);
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) throw new Error('Unknown Access signing key');

  const key = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const signed = new TextEncoder().encode(`${headerSeg}.${payloadSeg}`);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    key,
    base64UrlToBytes(signatureSeg),
    signed
  );
  if (!valid) throw new Error('Access token signature invalid');

  const claims = decodeJson<{
    iss?: string;
    aud?: string | string[];
    exp?: number;
    email?: string;
    sub?: string;
    custom?: { name?: string };
  }>(payloadSeg);

  if (claims.iss !== `https://${config.teamDomain}`)
    throw new Error('Access token issuer mismatch');

  const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!audiences.includes(config.aud)) throw new Error('Access token audience mismatch');

  if (typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()) {
    throw new Error('Access token expired');
  }

  if (typeof claims.email !== 'string' || !claims.email)
    throw new Error('Access token has no email');

  const name = claims.custom?.name ?? (await fetchName(token, config.teamDomain));

  return { email: claims.email, sub: claims.sub ?? '', name };
}
