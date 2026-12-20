// Shared container utilities and lifecycle helpers for DAST scan and BDD runners.
import { spawnSync } from 'node:child_process';
import { PINS, JUICE_SHOP_IMAGE, ZAP_IMAGE } from './pins.mjs';

export { PINS, JUICE_SHOP_IMAGE, ZAP_IMAGE };

/**
 * Runs a Docker CLI command synchronously, surfacing stderr on failure rather than
 * discarding diagnostics silently.
 */
export function docker(args, opts = {}) {
  const res = spawnSync('docker', args, { encoding: 'utf8', ...opts });
  if (res.error) {
    throw new Error(`docker ${args[0] ?? ''} failed to start: ${res.error.message}`);
  }
  if (res.status !== 0) {
    const detail = (res.stderr || res.stdout || '').trim();
    throw new Error(
      `docker ${args.join(' ')} exited ${res.status}${detail ? `: ${detail}` : ''}`,
    );
  }
  return res.stdout ?? '';
}

export const dockerQuiet = (args) =>
  spawnSync('docker', args, { stdio: 'ignore' });

export function stopAndRemoveContainer(containerName) {
  dockerQuiet(['rm', '-f', containerName]);
}

export function removeNetwork(networkName) {
  dockerQuiet(['network', 'rm', networkName]);
}

/**
 * Resolves and strictly validates the host loopback port for the BDD Juice Shop container.
 * Supports JUICE_SHOP_PORT environment variable for dynamic port allocation in concurrent/CI runs.
 * Rejects non-integer, zero, negative, or out-of-range values rather than silently falling back.
 */
export function getJuiceShopPort(defaultPort = 3000, rawValue = process.env.JUICE_SHOP_PORT) {
  if (rawValue === undefined || rawValue === '') {
    return defaultPort;
  }
  const value = String(rawValue).trim();
  if (!/^\d+$/.test(value)) {
    throw new Error(
      `Invalid JUICE_SHOP_PORT "${rawValue}": expected an integer between 1 and 65535.`,
    );
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(
      `Invalid JUICE_SHOP_PORT "${rawValue}": port must be between 1 and 65535.`,
    );
  }
  return parsed;
}

/**
 * Poll the loopback-published host port until Juice Shop answers HTTP requests (BDD runner).
 */
export async function waitForReady(port = 3000, timeoutMs = 180_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/`, {
        signal: AbortSignal.timeout(5_000),
      });
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error(
    `Juice Shop did not become ready on 127.0.0.1:${port} within ${timeoutMs / 1000}s`,
  );
}

/**
 * Poll Juice Shop strictly inside the private Docker bridge network using a bounded throwaway
 * container from the already digest-pinned ZAP image (which includes bash and curl).
 * This avoids publishing any host port on the intentionally vulnerable scan container and proves
 * private-network DNS resolution before zap-baseline.py starts.
 */
export function waitForContainerReady(network, targetUrl, containerName, timeoutMs = 180_000) {
  const intervalSec = 3;
  const attempts = Math.max(1, Math.ceil(timeoutMs / (intervalSec * 1000)));
  const probeScript =
    `i=1; while [ "$i" -le ${attempts} ]; do ` +
    'curl --silent --output /dev/null --fail --max-time 5 "$1" && exit 0; ' +
    `i=$((i + 1)); sleep ${intervalSec}; ` +
    'done; exit 1';

  const res = spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--network',
      network,
      '--entrypoint',
      'bash',
      ZAP_IMAGE,
      '-c',
      probeScript,
      '_',
      targetUrl,
    ],
    { encoding: 'utf8', timeout: timeoutMs + 15_000 },
  );

  if (res.error) {
    throw new Error(`Private-network readiness probe could not start: ${res.error.message}`);
  }
  if (res.status === 0) {
    return;
  }

  const inspect = spawnSync('docker', ['inspect', '-f', '{{.State.Running}}', containerName], {
    encoding: 'utf8',
  });
  const running = (inspect.stdout || '').trim() || 'unknown';
  const detail = (res.stderr || res.stdout || '').trim();
  throw new Error(
    `Juice Shop (${containerName}) did not become ready at ${targetUrl} on private network ` +
      `'${network}' within ${Math.round(timeoutMs / 1000)}s (container running=${running})` +
      `${detail ? `: ${detail}` : ''}`,
  );
}
