// Security containment negative controls (AG4-02, AG4-08):
// Proves active exploit tooling can only target http:// loopback origins and rejects invalid
// JUICE_SHOP_PORT values rather than silently accepting or falling back on bad configuration.

import { describe, expect, it } from 'vitest';

import { resolveTargetBaseUrl } from '../src/screenplay/target.js';
import { CallJuiceShop } from '../src/screenplay/call-juice-shop.js';
import { getJuiceShopPort } from '../scripts/docker-utils.mjs';

describe('resolveTargetBaseUrl (loopback-only http: containment)', () => {
  it('defaults to http://127.0.0.1:3000 when unset or empty', () => {
    expect(resolveTargetBaseUrl(undefined)).toBe('http://127.0.0.1:3000');
    expect(resolveTargetBaseUrl('')).toBe('http://127.0.0.1:3000');
  });

  it('accepts valid loopback http:// origins and strips trailing slashes', () => {
    expect(resolveTargetBaseUrl('http://localhost:3000')).toBe('http://localhost:3000');
    expect(resolveTargetBaseUrl('http://localhost:3000/')).toBe('http://localhost:3000');
    expect(resolveTargetBaseUrl('http://127.0.0.1:3001/')).toBe('http://127.0.0.1:3001');
    expect(resolveTargetBaseUrl('http://[::1]:3000/')).toBe('http://[::1]:3000');
  });

  it.each([
    ['https external host', 'https://example.com'],
    ['https loopback', 'https://localhost:3000'],
    ['http external host', 'http://example.com:3000'],
    ['unspecified wildcard bind address', 'http://0.0.0.0:3000'],
    ['RFC1918 LAN address', 'http://192.168.1.10:3000'],
    ['non-127.0.0.1 loopback-subnet host', 'http://127.0.0.2:3000'],
    ['embedded credentials', 'http://user:pass@localhost:3000'],
    ['non-root path', 'http://localhost:3000/rest/admin'],
    ['query string', 'http://localhost:3000/?foo=bar'],
    ['hash fragment', 'http://localhost:3000/#section'],
    ['malformed URL', 'not-a-url'],
  ])('negative control: rejects %s (%s)', (_label, invalidUrl) => {
    expect(() => resolveTargetBaseUrl(invalidUrl)).toThrow();
    expect(() => CallJuiceShop.at(invalidUrl)).toThrow();
  });
});

describe('getJuiceShopPort (strict port validation)', () => {
  it('returns the default port when unset or empty and accepts valid TCP ports', () => {
    expect(getJuiceShopPort(3000, undefined)).toBe(3000);
    expect(getJuiceShopPort(3000, '')).toBe(3000);
    expect(getJuiceShopPort(3000, '1')).toBe(1);
    expect(getJuiceShopPort(3000, '3001')).toBe(3001);
    expect(getJuiceShopPort(3000, '65535')).toBe(65535);
  });

  it.each(['0', '-1', '65536', 'abc', '3000abc', '3000.5', '   '])(
    'negative control: throws on invalid port "%s"',
    (badPort) => {
      expect(() => getJuiceShopPort(3000, badPort)).toThrow(/Invalid JUICE_SHOP_PORT/i);
    },
  );
});
