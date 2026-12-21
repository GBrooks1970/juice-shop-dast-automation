// Single-source-of-truth parity guard for container image digest pins (AG4-07 / design note §3).

import { describe, expect, it } from 'vitest';

import { PINS as EXPECTED_PINS } from '../src/findings/expected-classes.js';
import {
  PINS as SOURCE_PINS,
  JUICE_SHOP_IMAGE as SOURCE_JUICE_SHOP_IMAGE,
  ZAP_IMAGE as SOURCE_ZAP_IMAGE,
} from '../scripts/pins.mjs';
import {
  PINS as DOCKER_UTILS_PINS,
  JUICE_SHOP_IMAGE,
  ZAP_IMAGE,
} from '../scripts/docker-utils.mjs';

const SHA256_DIGEST = /^sha256:[0-9a-f]{64}$/;

describe('container image pins (single source of truth)', () => {
  it('shares the exact same PINS reference across scripts/pins.mjs, docker-utils.mjs, and expected-classes.ts', () => {
    expect(EXPECTED_PINS).toBe(SOURCE_PINS);
    expect(DOCKER_UTILS_PINS).toBe(SOURCE_PINS);
    expect(JUICE_SHOP_IMAGE).toBe(SOURCE_JUICE_SHOP_IMAGE);
    expect(ZAP_IMAGE).toBe(SOURCE_ZAP_IMAGE);
  });

  it('pins both images by valid SHA-256 digest and matches the documented contract versions', () => {
    expect(SOURCE_PINS.juiceShop.version).toBe('20.1.1');
    expect(SOURCE_PINS.juiceShop.digest).toMatch(SHA256_DIGEST);
    expect(JUICE_SHOP_IMAGE).toBe(
      `${SOURCE_PINS.juiceShop.repository}@${SOURCE_PINS.juiceShop.digest}`,
    );

    expect(SOURCE_PINS.zap.version).toBe('2.17.0');
    expect(SOURCE_PINS.zap.digest).toMatch(SHA256_DIGEST);
    expect(ZAP_IMAGE).toBe(`${SOURCE_PINS.zap.repository}@${SOURCE_PINS.zap.digest}`);
  });
});
