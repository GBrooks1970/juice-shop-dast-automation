// Applies the positive-detection verdict (design note §4) to the scan output and sets the exit code.
// This — not zap-baseline.py's exit status — is the lane's pass/fail signal.

import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

import { evaluate, formatVerdict } from '../src/findings/verdict.js';
import { PINS } from '../src/findings/expected-classes.js';
import { parseZapReportJson } from '../src/findings/zap-report.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_REPORT = resolve(ROOT, 'reports/report.json');

export interface CheckFindingsOptions {
  reportPath?: string;
  log?: (message: string) => void;
  error?: (message: string) => void;
}

/**
 * Parses and evaluates the ZAP JSON report, failing closed on missing, unreadable, empty,
 * malformed, or schema-invalid input. Returns exit code 0 on PASS or 1 on FAIL/error.
 */
export function runCheckFindings(options: CheckFindingsOptions = {}): number {
  const reportPath = options.reportPath ?? DEFAULT_REPORT;
  const log = options.log ?? console.log;
  const error = options.error ?? console.error;

  if (!existsSync(reportPath)) {
    error(`dast: ${reportPath} not found — run \`npm run scan\` first.`);
    return 1;
  }

  let rawText: string;
  try {
    rawText = readFileSync(reportPath, 'utf8');
  } catch (err) {
    error(
      `dast: could not read ${reportPath}: ${err instanceof Error ? err.message : String(err)}`,
    );
    return 1;
  }

  let report;
  try {
    report = parseZapReportJson(rawText);
  } catch (err) {
    error(`dast: ${err instanceof Error ? err.message : String(err)}`);
    return 1;
  }

  const verdict = evaluate(report);

  log(
    `dast: Juice Shop ${PINS.juiceShop.version} (intentionally vulnerable OWASP training target) ` +
      `scanned by ZAP ${PINS.zap.version}`,
  );
  log(formatVerdict(verdict));

  return verdict.pass ? 0 : 1;
}

function parseCliReportArg(argv: string[]): string | undefined {
  const flagIndex = argv.indexOf('--report');
  if (flagIndex === -1) return undefined;
  const value = argv[flagIndex + 1];
  return value ? resolve(value) : undefined;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const reportPath = parseCliReportArg(process.argv.slice(2));
  process.exit(runCheckFindings(reportPath ? { reportPath } : {}));
}
