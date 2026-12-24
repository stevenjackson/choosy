import { describe, expect, it } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';
import { accessIdentity } from './identity';

const config = { teamDomain: 'testteam.cloudflareaccess.com', aud: 'test-aud' };

describe('accessIdentity', () => {
  it('throws 401 when the Access header is missing', async () => {
    const event = { request: new Request('https://example.test/') } as RequestEvent;

    await expect(accessIdentity(config).whoIs(event)).rejects.toMatchObject({
      status: 401
    });
  });

  it('throws 401 when the Access token does not verify', async () => {
    const event = {
      request: new Request('https://example.test/', {
        headers: { 'cf-access-jwt-assertion': 'not.a.jwt' }
      })
    } as RequestEvent;

    await expect(accessIdentity(config).whoIs(event)).rejects.toMatchObject({
      status: 401
    });
  });
});
