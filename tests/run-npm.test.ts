// Guards the Windows-safe way the repeatability probe starts npm (backlog DAST-M5 / DAST-M6).
// On Windows, current Node cannot spawn `npm.cmd` without a shell (EINVAL), and Node 24 emits
// [DEP0190] when passing an args array with `{ shell: true }`. These tests verify every platform
// branch never sets `shell: true` and spawn a real `npm --version` asserting zero DEP0190 stderr.

import { describe, expect, it } from 'vitest';

import { npmInvocation, runNpm } from '../scripts/run-npm.mjs';

const NODE = 'C:\\node\\node.exe';
const NPM_CLI = 'C:\\node\\node_modules\\npm\\bin\\npm-cli.js';

describe('npmInvocation', () => {
  it('starts npm through node and npm_execpath, with no shell, on Windows', () => {
    const run = npmInvocation(['run', 'dast'], { npm_execpath: NPM_CLI }, 'win32', NODE);
    expect(run).toEqual({ command: NODE, args: [NPM_CLI, 'run', 'dast'], options: {} });
  });

  it('starts npm the same way on Linux when npm_execpath is set', () => {
    const run = npmInvocation(
      ['run', 'dast'],
      { npm_execpath: '/usr/lib/node_modules/npm/bin/npm-cli.js' },
      'linux',
      '/usr/bin/node',
    );
    expect(run.command).toBe('/usr/bin/node');
    expect(run.args).toEqual(['/usr/lib/node_modules/npm/bin/npm-cli.js', 'run', 'dast']);
    expect(run.options.shell).toBeUndefined();
  });

  it('uses bundled npm-cli.js adjacent to node.exe on Windows when npm_execpath is unset', () => {
    const run = npmInvocation(
      ['run', 'dast'],
      {},
      'win32',
      NODE,
      (candidate) => candidate === NPM_CLI,
    );
    expect(run).toEqual({ command: NODE, args: [NPM_CLI, 'run', 'dast'], options: {} });
    expect(run.options.shell).toBeUndefined();
  });

  it('falls back to explicit cmd.exe without shell: true on Windows when npm-cli.js is absent', () => {
    const run = npmInvocation(['run', 'dast'], {}, 'win32', NODE, () => false);
    expect(run).toEqual({
      command: 'cmd.exe',
      args: ['/d', '/s', '/c', 'npm', 'run', 'dast'],
      options: {},
    });
    expect(run.options.shell).toBeUndefined();
  });

  it('falls back to plain npm without a shell on Linux when npm_execpath is unset', () => {
    expect(npmInvocation(['run', 'dast'], {}, 'linux', '/usr/bin/node')).toEqual({
      command: 'npm',
      args: ['run', 'dast'],
      options: {},
    });
  });
});

describe('runNpm (real spawn)', () => {
  it('runs `npm --version` through the fallback path without emitting DEP0190', () => {
    const env = { ...process.env };
    delete env.npm_execpath;
    const result = runNpm(['--version'], { encoding: 'utf8' }, env);
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(0);
    expect(String(result.stdout).trim()).toMatch(/^\d+\.\d+\.\d+/);
    expect(String(result.stderr ?? '')).not.toContain('DEP0190');
  });

  it.runIf(Boolean(process.env.npm_execpath))(
    'runs `npm --version` through npm_execpath without emitting DEP0190',
    () => {
      const result = runNpm(['--version'], { encoding: 'utf8' });
      expect(result.error).toBeUndefined();
      expect(result.status).toBe(0);
      expect(String(result.stdout).trim()).toMatch(/^\d+\.\d+\.\d+/);
      expect(String(result.stderr ?? '')).not.toContain('DEP0190');
    },
  );
});
