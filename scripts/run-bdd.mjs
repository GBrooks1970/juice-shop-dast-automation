// Boots the pinned OWASP Juice Shop on loopback only, runs the BDD exploit-confirmation scenarios
// against it, and tears down (design note §6, §9). Mirrors run-scan.mjs.
//
// SAFETY (design note §7): the scenarios exploit an INTENTIONALLY VULNERABLE target. They run only
// against the container this script starts on 127.0.0.1; JUICE_SHOP_URL is set to that loopback
// instance and validated again inside src/screenplay/target.ts.
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import {
  JUICE_SHOP_IMAGE,
  docker,
  stopAndRemoveContainer,
  waitForReady,
  getJuiceShopPort,
} from './docker-utils.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = getJuiceShopPort(3000);
const CONTAINER = PORT === 3000 ? 'juice-shop-bdd-target' : `juice-shop-bdd-target-${PORT}`;

let tornDown = false;
function teardown() {
  if (tornDown) return;
  tornDown = true;
  console.log('bdd: tearing down');
  stopAndRemoveContainer(CONTAINER);
}

const onSigInt = () => {
  teardown();
  process.exit(130);
};
const onSigTerm = () => {
  teardown();
  process.exit(143);
};

process.once('SIGINT', onSigInt);
process.once('SIGTERM', onSigTerm);

stopAndRemoveContainer(CONTAINER);
let failed = false;
try {
  console.log(
    `bdd: starting Juice Shop (${JUICE_SHOP_IMAGE.split('@')[0]}) on 127.0.0.1:${PORT}`,
  );
  docker([
    'run',
    '-d',
    '--name',
    CONTAINER,
    '-p',
    `127.0.0.1:${PORT}:3000`,
    JUICE_SHOP_IMAGE,
  ]);
  await waitForReady(PORT);
  console.log('bdd: running exploit-confirmation scenarios');
  // Invoke cucumber via node --import tsx/esm so the TypeScript steps load without a build step and
  // without relying on shell/NODE_OPTIONS behaviour (portable across bash and pwsh).
  const cucumberBin = resolve(ROOT, 'node_modules/@cucumber/cucumber/bin/cucumber.js');
  execFileSync('node', ['--import', 'tsx/esm', cucumberBin], {
    stdio: 'inherit',
    cwd: ROOT,
    env: {
      ...process.env,
      JUICE_SHOP_URL: `http://127.0.0.1:${PORT}`,
    },
  });
} catch (err) {
  failed = true;
  console.error(`bdd: ${err instanceof Error ? err.message : err}`);
} finally {
  teardown();
  process.removeListener('SIGINT', onSigInt);
  process.removeListener('SIGTERM', onSigTerm);
}
process.exit(failed ? 1 : 0);
