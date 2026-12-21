// The single, fixed target for the confirmation lane.
//
// SAFETY (design note §7 — non-negotiable): the exploit scenarios run ONLY against the locally
// booted, pinned Juice Shop on loopback. JUICE_SHOP_URL is strictly validated to accept only
// http:// loopback origins (localhost, 127.0.0.1, [::1]) with no credentials, path, query, or
// fragment, so active exploit tasks can never be aimed at an external host.

const DEFAULT_TARGET_URL = 'http://127.0.0.1:3000';
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Validates and normalises the active-exploit target base URL.
 * Rejects any non-http:, non-loopback, credential-bearing, query/fragment, or non-root URL.
 */
export function resolveTargetBaseUrl(rawUrl?: string): string {
  const candidate = rawUrl === undefined || rawUrl === '' ? DEFAULT_TARGET_URL : rawUrl;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(
      `Invalid JUICE_SHOP_URL "${candidate}": must be a valid loopback http:// URL.`,
    );
  }

  if (parsed.protocol !== 'http:') {
    throw new Error(
      `Refusing JUICE_SHOP_URL "${candidate}": only http: loopback targets are permitted.`,
    );
  }

  if (!LOOPBACK_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error(
      `Refusing JUICE_SHOP_URL "${candidate}": hostname "${parsed.hostname}" is not a permitted ` +
        'loopback address (localhost, 127.0.0.1, [::1]).',
    );
  }

  if (parsed.username !== '' || parsed.password !== '') {
    throw new Error(
      `Refusing JUICE_SHOP_URL "${candidate}": credentials are not permitted in target URLs.`,
    );
  }

  if (parsed.search !== '' || parsed.hash !== '') {
    throw new Error(
      `Refusing JUICE_SHOP_URL "${candidate}": query strings and fragments are not permitted.`,
    );
  }

  if (parsed.pathname !== '' && parsed.pathname !== '/') {
    throw new Error(
      `Refusing JUICE_SHOP_URL "${candidate}": non-root path "${parsed.pathname}" is not permitted.`,
    );
  }

  return parsed.origin;
}

export const TARGET_BASE_URL = resolveTargetBaseUrl(process.env.JUICE_SHOP_URL);
