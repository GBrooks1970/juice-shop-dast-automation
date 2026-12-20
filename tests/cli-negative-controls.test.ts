// CLI negative-control suite (backlog DAST-C1, AG4-03, AG4-04):
// Proves scripts/check-findings.ts, scripts/build-pages.ts, and scripts/run-scan.mjs fail closed
// on missing, empty, malformed, schema-invalid, or failing-verdict inputs — and that runScan()
// always runs teardown() in finally while publishing zero host ports.

import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { runCheckFindings } from '../scripts/check-findings.js';
import { runBuildPages } from '../scripts/build-pages.js';
import { runScan } from '../scripts/run-scan.mjs';
import { PINS } from '../src/findings/expected-classes.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURE_PASS_JSON = readFileSync(
  join(ROOT, 'tests', 'fixtures', 'zap-baseline-run1.json'),
  'utf8',
);
const SAMPLE_ZAP_HTML = '<!DOCTYPE html><html><head></head><body><h1>ZAP Scanning Report</h1></body></html>';

const tempDirs: string[] = [];
function makeTempDir(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe('scripts/check-findings.ts — DAST-C1 negative controls', () => {
  it('exits 1 with stderr diagnostic when report.json is missing', () => {
    const dir = makeTempDir('dast-check-missing-');
    const errors: string[] = [];
    const code = runCheckFindings({
      reportPath: join(dir, 'report.json'),
      log: () => {},
      error: (m) => errors.push(m),
    });
    expect(code).toBe(1);
    expect(errors.join('\n')).toMatch(/not found/i);
  });

  it.each([
    ['0-byte file', ''],
    ['invalid JSON', '{not-json'],
    ['JSON null', 'null'],
    ['missing site array', '{}'],
    [
      'malformed alert riskdesc',
      JSON.stringify({
        site: [{ alerts: [{ pluginid: '99999', alert: 'Odd', riskdesc: 'Bogus (High)' }] }],
      }),
    ],
    [
      'alert missing pluginid',
      JSON.stringify({
        site: [{ alerts: [{ alert: 'No id', riskdesc: 'Medium (High)' }] }],
      }),
    ],
  ])('exits 1 with stderr diagnostic on %s', (_label, payload) => {
    const dir = makeTempDir('dast-check-bad-');
    const reportPath = join(dir, 'report.json');
    writeFileSync(reportPath, payload, 'utf8');
    const errors: string[] = [];
    const code = runCheckFindings({
      reportPath,
      log: () => {},
      error: (m) => errors.push(m),
    });
    expect(code).toBe(1);
    expect(errors.join('\n')).toMatch(/invalid zap report/i);
  });

  it('exits 1 on a schema-valid but failing-verdict report', () => {
    const dir = makeTempDir('dast-check-fail-');
    const reportPath = join(dir, 'report.json');
    writeFileSync(reportPath, JSON.stringify({ site: [] }), 'utf8');
    const logs: string[] = [];
    const code = runCheckFindings({
      reportPath,
      log: (m) => logs.push(m),
      error: () => {},
    });
    expect(code).toBe(1);
    expect(logs.join('\n')).toContain('DAST verdict: FAIL');
  });

  it('exits 0 on the passing reference report', () => {
    const dir = makeTempDir('dast-check-pass-');
    const reportPath = join(dir, 'report.json');
    writeFileSync(reportPath, FIXTURE_PASS_JSON, 'utf8');
    const logs: string[] = [];
    const code = runCheckFindings({
      reportPath,
      log: (m) => logs.push(m),
      error: () => {},
    });
    expect(code).toBe(0);
    expect(logs.join('\n')).toContain('DAST verdict: PASS');
  });
});

describe('scripts/build-pages.ts — DAST-C1 negative controls', () => {
  it('exits 1 and writes zero files when report.json is missing', () => {
    const reportsDir = makeTempDir('dast-pages-reports-');
    const siteDir = makeTempDir('dast-pages-site-');
    writeFileSync(join(reportsDir, 'report.html'), SAMPLE_ZAP_HTML, 'utf8');
    const errors: string[] = [];
    const code = runBuildPages({
      reportsDir,
      siteDir,
      log: () => {},
      error: (m) => errors.push(m),
    });
    expect(code).toBe(1);
    expect(errors.join('\n')).toMatch(/missing/i);
    expect(readdirSync(siteDir)).toEqual([]);
  });

  it('exits 1 and writes zero files when report.html is missing', () => {
    const reportsDir = makeTempDir('dast-pages-reports-');
    const siteDir = makeTempDir('dast-pages-site-');
    writeFileSync(join(reportsDir, 'report.json'), FIXTURE_PASS_JSON, 'utf8');
    const errors: string[] = [];
    const code = runBuildPages({
      reportsDir,
      siteDir,
      log: () => {},
      error: (m) => errors.push(m),
    });
    expect(code).toBe(1);
    expect(errors.join('\n')).toMatch(/missing/i);
    expect(readdirSync(siteDir)).toEqual([]);
  });

  it.each([
    ['empty report.json', '', SAMPLE_ZAP_HTML],
    ['unparseable report.json', '{broken', SAMPLE_ZAP_HTML],
    ['empty report.html', FIXTURE_PASS_JSON, '   '],
    ['failing verdict report', JSON.stringify({ site: [] }), SAMPLE_ZAP_HTML],
  ])('exits 1 and writes zero files on %s', (_label, jsonText, htmlText) => {
    const reportsDir = makeTempDir('dast-pages-reports-');
    const siteDir = makeTempDir('dast-pages-site-');
    writeFileSync(join(reportsDir, 'report.json'), jsonText, 'utf8');
    writeFileSync(join(reportsDir, 'report.html'), htmlText, 'utf8');
    const errors: string[] = [];
    const code = runBuildPages({
      reportsDir,
      siteDir,
      log: () => {},
      error: (m) => errors.push(m),
    });
    expect(code).toBe(1);
    expect(errors.length).toBeGreaterThan(0);
    expect(readdirSync(siteDir)).toEqual([]);
  });

  it('writes framed index.html, framed zap-report.html, and .nojekyll on a passing scan', () => {
    const reportsDir = makeTempDir('dast-pages-reports-');
    const siteDir = makeTempDir('dast-pages-site-');
    writeFileSync(join(reportsDir, 'report.json'), FIXTURE_PASS_JSON, 'utf8');
    writeFileSync(join(reportsDir, 'report.html'), SAMPLE_ZAP_HTML, 'utf8');
    const code = runBuildPages({
      reportsDir,
      siteDir,
      now: () => '2026-12-20T00:00:00.000Z',
      log: () => {},
      error: () => {},
    });
    expect(code).toBe(0);
    expect(existsSync(join(siteDir, 'index.html'))).toBe(true);
    expect(existsSync(join(siteDir, 'zap-report.html'))).toBe(true);
    expect(existsSync(join(siteDir, '.nojekyll'))).toBe(true);
    const wrappedZap = readFileSync(join(siteDir, 'zap-report.html'), 'utf8');
    expect(wrappedZap).toMatch(/intentionally vulnerable/i);
    expect(wrappedZap).toContain(PINS.juiceShop.version);
    expect(wrappedZap).toContain(PINS.zap.version);
    expect(wrappedZap).toContain('<h1>ZAP Scanning Report</h1>');
  });
});

describe('scripts/run-scan.mjs — AG4-02, AG4-03, and DAST-C1 negative controls', () => {
  it('publishes zero host ports and always executes teardown() when ZAP writes no reports', async () => {
    const reportsDir = makeTempDir('dast-scan-noreport-');
    const dockerCalls: string[][] = [];
    const teardown = vi.fn();
    const errors: string[] = [];

    const code = await runScan({
      reportsDir,
      log: () => {},
      error: (m) => errors.push(m),
      preClean: () => {},
      docker: (args) => {
        dockerCalls.push(args);
        return '';
      },
      waitForContainerReady: () => {},
      runZap: () => ({ status: 2 }),
      teardown,
    });

    expect(code).toBe(1);
    expect(teardown).toHaveBeenCalledTimes(1);
    expect(errors.join('\n')).toMatch(/did not write non-empty reports/i);

    const runCall = dockerCalls.find((args) => args[0] === 'run');
    expect(runCall).toBeDefined();
    expect(runCall).not.toContain('-p');
    expect(runCall).not.toContain('--publish');
  });

  it('exits 1 and executes teardown() when ZAP reports are 0 bytes', async () => {
    const reportsDir = makeTempDir('dast-scan-empty-');
    const teardown = vi.fn();

    const code = await runScan({
      reportsDir,
      log: () => {},
      error: () => {},
      preClean: () => {},
      docker: () => '',
      waitForContainerReady: () => {},
      runZap: (dir) => {
        writeFileSync(join(dir, 'report.json'), '', 'utf8');
        writeFileSync(join(dir, 'report.html'), SAMPLE_ZAP_HTML, 'utf8');
        return { status: 2 };
      },
      teardown,
    });

    expect(code).toBe(1);
    expect(teardown).toHaveBeenCalledTimes(1);
  });

  it('exits 1 and executes teardown() when docker spawn fails with zap.error (ENOENT)', async () => {
    const reportsDir = makeTempDir('dast-scan-enoent-');
    const teardown = vi.fn();
    const errors: string[] = [];

    const code = await runScan({
      reportsDir,
      log: () => {},
      error: (m) => errors.push(m),
      preClean: () => {},
      docker: () => '',
      waitForContainerReady: () => {},
      runZap: () => ({ status: null, error: new Error('spawnSync docker ENOENT') }),
      teardown,
    });

    expect(code).toBe(1);
    expect(teardown).toHaveBeenCalledTimes(1);
    expect(errors.join('\n')).toMatch(/failed to start.*ENOENT/i);
  });

  it('exits 0 and executes teardown() when both non-empty reports are written', async () => {
    const reportsDir = makeTempDir('dast-scan-ok-');
    const teardown = vi.fn();

    const code = await runScan({
      reportsDir,
      log: () => {},
      error: () => {},
      preClean: () => {},
      docker: () => '',
      waitForContainerReady: () => {},
      runZap: (dir) => {
        writeFileSync(join(dir, 'report.json'), FIXTURE_PASS_JSON, 'utf8');
        writeFileSync(join(dir, 'report.html'), SAMPLE_ZAP_HTML, 'utf8');
        return { status: 2 };
      },
      teardown,
    });

    expect(code).toBe(0);
    expect(teardown).toHaveBeenCalledTimes(1);
  });
});

describe('real CLI subprocess negative controls (DAST-C1)', () => {
  it('scripts/check-findings.ts exits 1 as a subprocess on missing and corrupt reports', () => {
    const dir = makeTempDir('dast-subproc-check-');

    const missingRes = spawnSync(
      process.execPath,
      ['--import', 'tsx/esm', join(ROOT, 'scripts', 'check-findings.ts'), '--report', join(dir, 'missing.json')],
      { cwd: ROOT, encoding: 'utf8' },
    );
    expect(missingRes.error).toBeUndefined();
    expect(missingRes.status).toBe(1);
    expect(missingRes.stderr).toMatch(/not found/i);

    const corruptPath = join(dir, 'corrupt.json');
    writeFileSync(corruptPath, '{corrupt', 'utf8');
    const corruptRes = spawnSync(
      process.execPath,
      ['--import', 'tsx/esm', join(ROOT, 'scripts', 'check-findings.ts'), '--report', corruptPath],
      { cwd: ROOT, encoding: 'utf8' },
    );
    expect(corruptRes.error).toBeUndefined();
    expect(corruptRes.status).toBe(1);
    expect(corruptRes.stderr).toMatch(/malformed json/i);
  });

  it('scripts/build-pages.ts exits 1 as a subprocess on empty reports without writing site/', () => {
    const reportsDir = makeTempDir('dast-subproc-pages-in-');
    const siteDir = makeTempDir('dast-subproc-pages-out-');
    writeFileSync(join(reportsDir, 'report.json'), '', 'utf8');
    writeFileSync(join(reportsDir, 'report.html'), SAMPLE_ZAP_HTML, 'utf8');

    const res = spawnSync(
      process.execPath,
      [
        '--import',
        'tsx/esm',
        join(ROOT, 'scripts', 'build-pages.ts'),
        '--reports-dir',
        reportsDir,
        '--site-dir',
        siteDir,
      ],
      { cwd: ROOT, encoding: 'utf8' },
    );
    expect(res.error).toBeUndefined();
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/empty/i);
    expect(readdirSync(siteDir)).toEqual([]);
  });
});
