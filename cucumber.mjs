// DAST confirmation lane runner config (design note §6). Serial by default — scenarios share the
// locally-booted Juice Shop container while each scenario runs with its own fresh Actor/DastWorld.
// tsx/esm loads the TypeScript steps and the ESM screenplay modules without a build step.
// TS steps/screenplay are loaded via `node --import tsx/esm` (see the bdd scripts), not a cucumber
// `loader` entry — tsx v4 deprecated --loader in favour of --import.
export default {
  paths: ['features/**/*.feature'],
  import: ['features/support/**/*.ts', 'features/steps/**/*.ts'],
  format: ['progress'],
  strict: true,
};
