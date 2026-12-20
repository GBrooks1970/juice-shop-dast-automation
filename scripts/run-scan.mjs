// Boots the pinned OWASP Juice Shop and runs a pinned ZAP passive baseline scan against it,
// writing report.json + report.html to reports/ (design note §3, §9).
//
// SAFETY (design note §7 — non-negotiable): the scan target is HARD-CODED to the local container
// on a private Docker network with ZERO host ports published. It is deliberately NOT a parameter,
// env var or CLI argument, so there is no mechanism here capable of aiming a scan at any host we
// do not own. Do not add one.
//
// Juice Shop is an INTENTIONALLY VULNERABLE OWASP training target. Findings are expected.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import {
  JUICE_SHOP_IMAGE,
  ZAP_IMAGE,
  docker,
  stopAndRemoveContainer,
  removeNetwork,
  waitForContainerReady,
} from './docker-utils.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_REPORTS = resolve(ROOT, 'reports');

const NETWORK = 'juice-shop-dast';
const CONTAINER = 'juice-shop-dast-target';
const TARGET_PORT = 3000;
/** The one and only scan target. Not configurable — see the SAFETY note above. */
const TARGET_URL = `http://${CONTAINER}:${TARGET_PORT}`;

function defaultTeardown(log) {
  log('dast: tearing down');
  stopAndRemoveContainer(CONTAINER);
  removeNetwork(NETWORK);
}

function defaultRunZap(reportsDir) {
  // ZAP's container user (uid 1000) differs from the GitHub Actions runner user (uid 1001) and
  // requires writable /home/zap/.ZAP plus /zap/wrk; changing container UID risks Linux CI
  // permission breakage without an upstream ZAP image change, while the container is --rm
  // discarded immediately and writes only inside gitignored reports/.
  //
  // The traditional spider does not execute this Angular SPA, so -j adds ZAP's browser-backed
  // Ajax spider. Both spiders remain time-bounded by -m and only feed the passive scanner; no
  // active scan is introduced.
  //
  // NOTE: zap-baseline.py exits NON-ZERO whenever any WARN exists, which is ALWAYS true for this
  // deliberately-vulnerable target. Its exit code is therefore NOT the verdict and must not be
  // treated as failure — the verdict comes from parsing report.json (npm run scan:verdict).
  return spawnSync(
    'docker',
    [
      'run',
      '--rm',
      '--network',
      NETWORK,
      '-u',
      'root',
      '-v',
      `${reportsDir}:/zap/wrk:rw`,
      ZAP_IMAGE,
      'zap-baseline.py',
      '-t',
      TARGET_URL,
      '-J',
      'report.json',
      '-r',
      'report.html',
      '-j',
      '-m',
      '2',
      '-T',
      '5',
    ],
    { stdio: 'inherit' },
  );
}

/**
 * Orchestrates an isolated private-network passive baseline scan and guarantees container/network
 * teardown on every exit path (including missing reports, spawn errors, and SIGINT/SIGTERM).
 * Returns exit code 0 on successful report generation or 1 on any failure.
 */
export async function runScan(deps = {}) {
  const reportsDir = deps.reportsDir ?? DEFAULT_REPORTS;
  const log = deps.log ?? console.log;
  const error = deps.error ?? console.error;
  const dockerCmd = deps.docker ?? docker;
  const waitReady = deps.waitForContainerReady ?? waitForContainerReady;
  const runZap = deps.runZap ?? (() => defaultRunZap(reportsDir));
  const fsExists = deps.existsSync ?? existsSync;
  const fsStat = deps.statSync ?? statSync;
  const fsMkdir = deps.mkdirSync ?? mkdirSync;
  const fsRm = deps.rmSync ?? rmSync;
  const teardownFn = deps.teardown ?? (() => defaultTeardown(log));
  const preCleanFn =
    deps.preClean ??
    (() => {
      stopAndRemoveContainer(CONTAINER);
      removeNetwork(NETWORK);
    });
  const installSignalHandlers = deps.installSignalHandlers ?? false;

  let tornDown = false;
  const safeTeardown = () => {
    if (tornDown) return;
    tornDown = true;
    teardownFn();
  };

  const onSigInt = () => {
    safeTeardown();
    process.exit(130);
  };
  const onSigTerm = () => {
    safeTeardown();
    process.exit(143);
  };

  if (installSignalHandlers) {
    process.once('SIGINT', onSigInt);
    process.once('SIGTERM', onSigTerm);
  }

  let failed = false;
  try {
    preCleanFn(); // clear anything a previous interrupted run left behind
    fsRm(reportsDir, { recursive: true, force: true });
    fsMkdir(reportsDir, { recursive: true });

    log('dast: creating isolated network');
    dockerCmd(['network', 'create', NETWORK]);

    log(`dast: starting Juice Shop (${JUICE_SHOP_IMAGE.split('@')[0]}) with zero host ports`);
    dockerCmd(['run', '-d', '--name', CONTAINER, '--network', NETWORK, JUICE_SHOP_IMAGE]);

    log('dast: waiting for private-network readiness');
    await waitReady(NETWORK, TARGET_URL, CONTAINER);

    log(`dast: running ZAP passive baseline against ${TARGET_URL}`);
    const zap = runZap(reportsDir);
    if (zap.error) {
      error(`dast: ZAP container failed to start: ${zap.error.message}`);
      failed = true;
    } else {
      log(`dast: zap-baseline.py exit=${zap.status} (non-zero is expected on this target)`);
      const reportJson = resolve(reportsDir, 'report.json');
      const reportHtml = resolve(reportsDir, 'report.html');
      const jsonReady = fsExists(reportJson) && fsStat(reportJson).size > 0;
      const htmlReady = fsExists(reportHtml) && fsStat(reportHtml).size > 0;
      if (!jsonReady || !htmlReady) {
        error(
          'dast: ZAP did not write non-empty reports/report.{json,html} — check container write ' +
            'permissions on the mounted reports directory. Failing loudly rather than reporting a ' +
            'vacuous pass.',
        );
        failed = true;
      } else {
        log('dast: wrote reports/report.json + reports/report.html');
      }
    }
  } catch (err) {
    failed = true;
    error(`dast: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    safeTeardown();
    if (installSignalHandlers) {
      process.removeListener('SIGINT', onSigInt);
      process.removeListener('SIGTERM', onSigTerm);
    }
  }

  return failed ? 1 : 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const code = await runScan({ installSignalHandlers: true });
  process.exit(code);
}
