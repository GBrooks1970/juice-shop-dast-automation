// Starts npm in a way that works on Windows as well as Linux (backlog DAST-M5 / DAST-M6).
// Current Node refuses to spawn a `.cmd` such as `npm.cmd` without a shell on Windows (EINVAL),
// and Node 24 emits [DEP0190] when passing an args array with `{ shell: true }`.
// We therefore start npm via node + npm_execpath when available, then via the bundled npm-cli.js
// adjacent to process.execPath on Windows, and finally via explicit cmd.exe without shell: true.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { win32 } from 'node:path';

/**
 * Describes how to start npm with the given arguments without ever using `{ shell: true }`.
 *
 * 1. `npm_execpath` set (the normal case under `npm run`): node plus npm's own CLI script.
 *    Identical on every platform.
 * 2. Otherwise on Windows: node plus the bundled `node_modules/npm/bin/npm-cli.js` adjacent to
 *    `execPath` when present; if absent, explicit `cmd.exe /d /s /c npm ...args` (no `shell: true`,
 *    avoiding Node 24's [DEP0190] warning).
 * 3. Otherwise: plain `npm`.
 */
export function npmInvocation(
  args,
  env = process.env,
  platform = process.platform,
  execPath = process.execPath,
  fileExists = existsSync,
) {
  if (env.npm_execpath) {
    return { command: execPath, args: [env.npm_execpath, ...args], options: {} };
  }
  if (platform === 'win32') {
    const bundledNpmCli = win32.join(
      win32.dirname(execPath),
      'node_modules',
      'npm',
      'bin',
      'npm-cli.js',
    );
    if (fileExists(bundledNpmCli)) {
      return { command: execPath, args: [bundledNpmCli, ...args], options: {} };
    }
    return {
      command: env.ComSpec || 'cmd.exe',
      args: ['/d', '/s', '/c', 'npm', ...args],
      options: {},
    };
  }
  return { command: 'npm', args: [...args], options: {} };
}

/** Runs npm synchronously with the given arguments; returns the `spawnSync` result. */
export function runNpm(args, spawnOptions = {}, env = process.env) {
  const { command, args: argv, options } = npmInvocation(args, env);
  return spawnSync(command, argv, { ...options, ...spawnOptions, env });
}
