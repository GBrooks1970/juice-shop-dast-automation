// Runs the fail-closed DAST contract three times from fresh containers and records whether the
// reviewed gating class set is identical. This is an explicit evidence probe, not a retry: any
// failed iteration stops the probe and remains a failure, while preserving partial summary.json
// and report artefacts for CI failure diagnostics.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

import { classKey, gatingOnly, normalise, parseZapReportJson } from '../src/findings/zap-report.js';
import { runNpm } from './run-npm.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPORTS = resolve(ROOT, 'reports');
const EVIDENCE = resolve(ROOT, 'repeatability-reports');
const RUNS = 3;

interface RunEvidence {
  run: number;
  gatingClassCount: number;
  gatingClasses: string[];
}

interface RepeatabilitySummary {
  result: 'PASS' | 'FAIL';
  independentFreshContainerScans: number;
  completedRuns: number;
  gatingClassCount: number | null;
  failureReason?: string;
  runs: RunEvidence[];
}

function writeSummary(summary: RepeatabilitySummary): void {
  writeFileSync(resolve(EVIDENCE, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
}

function copyAvailableReports(runDir: string): void {
  mkdirSync(runDir, { recursive: true });
  const jsonSrc = resolve(REPORTS, 'report.json');
  const htmlSrc = resolve(REPORTS, 'report.html');
  if (existsSync(jsonSrc)) {
    cpSync(jsonSrc, resolve(runDir, 'report.json'));
  }
  if (existsSync(htmlSrc)) {
    cpSync(htmlSrc, resolve(runDir, 'report.html'));
  }
}

rmSync(EVIDENCE, { recursive: true, force: true });
mkdirSync(EVIDENCE, { recursive: true });

const evidence: RunEvidence[] = [];

for (let run = 1; run <= RUNS; run += 1) {
  console.log(`dast: repeatability probe ${run}/${RUNS} — fresh Juice Shop and ZAP containers`);
  // Via run-npm.mjs: spawning `npm.cmd` directly fails on Windows with EINVAL (backlog DAST-M5).
  const result = runNpm(['run', 'dast'], { cwd: ROOT, stdio: 'inherit' });
  const runDir = resolve(EVIDENCE, `run-${run}`);
  copyAvailableReports(runDir);

  if (result.error) {
    const reason = `run ${run}/${RUNS} could not start: ${result.error.message}`;
    console.error(`dast: repeatability probe ${reason}`);
    writeSummary({
      result: 'FAIL',
      independentFreshContainerScans: RUNS,
      completedRuns: evidence.length,
      gatingClassCount: evidence[0]?.gatingClassCount ?? null,
      failureReason: reason,
      runs: evidence,
    });
    process.exit(1);
  }

  if (result.status !== 0) {
    const reason = `run ${run}/${RUNS} exited ${result.status}`;
    console.error(`dast: repeatability probe FAIL — ${reason}`);
    writeSummary({
      result: 'FAIL',
      independentFreshContainerScans: RUNS,
      completedRuns: evidence.length,
      gatingClassCount: evidence[0]?.gatingClassCount ?? null,
      failureReason: reason,
      runs: evidence,
    });
    process.exit(1);
  }

  let classes: string[];
  try {
    const report = parseZapReportJson(readFileSync(resolve(runDir, 'report.json'), 'utf8'));
    classes = gatingOnly(normalise(report)).map(classKey);
  } catch (err) {
    const reason = `run ${run}/${RUNS} produced an invalid report: ${err instanceof Error ? err.message : String(err)}`;
    console.error(`dast: repeatability probe FAIL — ${reason}`);
    writeSummary({
      result: 'FAIL',
      independentFreshContainerScans: RUNS,
      completedRuns: evidence.length,
      gatingClassCount: evidence[0]?.gatingClassCount ?? null,
      failureReason: reason,
      runs: evidence,
    });
    process.exit(1);
  }

  evidence.push({ run, gatingClassCount: classes.length, gatingClasses: classes });
  console.log(`dast: repeatability probe ${run}/${RUNS} PASS — ${classes.length} gating classes`);
}

const firstRun = evidence[0];
const baseline = JSON.stringify(firstRun?.gatingClasses ?? []);
const mismatch = evidence.find(({ gatingClasses: classes }) => JSON.stringify(classes) !== baseline);
if (mismatch) {
  const reason = `run ${mismatch.run} produced a different class set`;
  console.error(`dast: repeatability probe FAIL — ${reason}`);
  writeSummary({
    result: 'FAIL',
    independentFreshContainerScans: RUNS,
    completedRuns: evidence.length,
    gatingClassCount: firstRun?.gatingClassCount ?? null,
    failureReason: reason,
    runs: evidence,
  });
  process.exit(1);
}

const summary: RepeatabilitySummary = {
  result: 'PASS',
  independentFreshContainerScans: RUNS,
  completedRuns: evidence.length,
  gatingClassCount: firstRun?.gatingClassCount ?? 0,
  runs: evidence,
};
writeSummary(summary);
console.log(
  `dast: repeatability probe PASS — ${RUNS}/${RUNS} fresh-container scans produced ` +
    `the same ${summary.gatingClassCount}-class gating set`,
);
