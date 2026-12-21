---
version: 1
created: 2026-12-15T20:22Z
updated: 2026-12-21T16:33Z
project: juice-shop-dast-automation
type: implementation-plan
item: DAST-M6
status: implemented
approved: "2026-12-16"
approved-by: Gary Brooks
merge-authority: owner
delivered: "2026-12-21"
delivered-by: Antigravity under Gary Brooks authority
pull-request: https://github.com/GBrooks1970/juice-shop-dast-automation/pull/18
merge-commit: ea2e85a0ee983feab517237a242ec4b5fb61598a
language: en-GB
---

# Implementation plan: DAST-M6 Security boundary, dependency audit, fail-closed gates and reconciliation

**Goal.** Reopen `juice-shop-dast-automation` briefly from `resting` to `active` under `DAST-M6` (Tranche 1 child plan of approved portfolio umbrella plan `XPS-01 v1`) to resolve all nine findings (`AG4-01` to `AG4-09`) from `CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z`, promote and deliver candidate `DAST-C1`, discharge dormant trigger `DAST-M2`, add the portfolio-wide weekly scheduled dependency-audit workflow (`D6`), and return the repository to `resting` with zero live backlog contradictions.

  - **In scope:**
    - Remediate all four active dev-only `npm audit` vulnerabilities (`source-map-js`, `vite`, `@vitest/mocker`, `vitest`), add a CI dependency-audit check in `.github/workflows/ci.yml`, and add the uniform weekly scheduled `.github/workflows/dependency-audit.yml` workflow (`AG4-01`, `D6`, `A6.2`).
    - Remove host port publication completely from `scripts/run-scan.mjs` and probe OWASP Juice Shop readiness strictly inside the private Docker network (`AG4-02`, `A6.3`); bind `scripts/run-bdd.mjs` strictly to `127.0.0.1`; enforce loopback-only `http:` URL validation in `src/screenplay/target.ts`.
    - Fix `scripts/run-scan.mjs` so missing-report or Docker spawn failures never call `process.exit(1)` inside `try` and always execute `finally { teardown(); }` (`AG4-03`, `A6.4`); add `SIGINT`/`SIGTERM` teardown guards and port-bounds validation (`AG4-08`).
    - Harden `src/findings/zap-report.ts` to fail closed on malformed JSON, non-array `site`, missing `pluginid`/`alert`, and unrecognised `riskdesc` bands while preserving genuine `Informational` findings as non-gating, and promote/implement `DAST-C1` CLI negative-control tests across `scripts/check-findings.ts`, `scripts/build-pages.ts`, and `scripts/run-scan.mjs` (`AG4-04`, `A6.4`).
    - Inject the mandatory section 1 framing banner into `site/zap-report.html` as well as `site/index.html`, upload raw ZAP and repeatability reports on failure as well as success in CI, and discharge dormant trigger `DAST-M2` by upgrading `actions/upload-artifact` to a SHA-pinned Node 24-compatible v7 release (`AG4-05`, `A6.5`).
    - Strengthen BDD Scenario 3 (poison-null-byte bypass) with a verified backup-body content check plus a 403 non-bypass control, fix the inaccurate `SQLi/XSS` verdict log line, and parameterise the login-session Question (`AG4-06`, `AG4-08`).
    - Expand `tsconfig.json` `include` to cover `scripts/**/*.ts` and `features/**/*.ts`, consolidate container image pins into one shared source of truth, migrate `scripts/run-repeatability-probe.mjs` to share `src/findings/zap-report.ts`, eliminate the Windows `DEP0190` deprecation warning in `scripts/run-npm.mjs`, align `package.json` `engines`/`license`, add `AbortSignal.timeout()` to `fetch()`, and reconcile documentation drift across `docs/dast-lane-design.md`, `docs/backlog.md`, `README.md`, and `cucumber.mjs` (`AG4-07`, `AG4-08`, `AG4-09`, `A6.5`).
  - **Out of scope / unchanged:**
    - Bumping the pinned OWASP Juice Shop (`20.1.1`) or OWASP ZAP (`2.17.0`) container digests (dormant trigger `DAST-M1` remains dormant; the seven-class positive-detection contract in `docs/dast-lane-design.md` section 4 stays unchanged).
    - Enabling active ZAP scanning or introducing any configurable external scan target (prohibited by owner decision `D2.2a` and design note section 7).
    - Upgrading `vitest` to major version `5.x` or `typescript` to `7.x` (stay on `vitest` `4.x` patch and `typescript` `5.9.x`).
    - Rewriting immutable historical artefacts (`docs/implementation-logs/`, prior approved plans, `.review/`, or past handovers).
    - Modifying `portfolio-landing` or merging any PR without separate, explicit owner merge authority.
  - **Acceptance criteria:**
    - `npm audit` exits `0` (`found 0 vulnerabilities`); both PR CI and `.github/workflows/dependency-audit.yml` pass.
    - `scripts/run-scan.mjs` publishes zero host ports and verifies Juice Shop readiness solely over the private Docker network; `scripts/run-bdd.mjs` binds `127.0.0.1:${PORT}:3000`; `resolveTargetBaseUrl()` rejects all non-loopback or non-`http:` URLs.
    - `npm run verify` passes with strict TypeScript checking across `src/`, `tests/`, `scripts/`, and `features/`, zero Node `DEP0190` warnings on Windows, and full positive plus failing negative-control unit tests covering `zap-report.ts`, `target.ts`, `run-scan.mjs` teardown, `check-findings.ts`, `build-pages.ts`, `wrapZapHtmlReport()`, and `pins`.
    - Live isolated Docker verification (`npm run dast`, `npm run bdd`, `npm run pages:build`, plus GitHub Actions `ci` and optional authorised branch `DAST repeatability probe`) passes with all 7 expected gating classes, 4 BDD scenarios green, framed `site/index.html` and `site/zap-report.html`, and preserved CI failure-artefact behaviour.
    - `docs/backlog.md`, `docs/dast-lane-design.md`, `README.md`, and `cucumber.mjs` have zero contradictions against verified `main` and live GitHub Pages.

## Evidence gathered before planning

All checks below ran strictly read-only on 2026-12-15 on Windows (Node `v24.18.0`, npm `11.16.0`) against `juice-shop-dast-automation` `main` at `479691fe43d3846429e583353953a519e1e9d223` (`479691f`, clean working tree, synced with `origin/main` after PR #17 merged the `Antigravity_Gemini_4_v1` review). Nothing in the repository or Docker engine was modified.

| Finding | Consequence for the plan |
|---|---|
| `git status --short --branch` is clean on `main...origin/main` at `479691f` (only PR #17 adding `.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z/` landed since reviewed baseline `94d7936`). | Zero concurrent code drift since the review; all findings `AG4-01` to `AG4-09` remain live and unaddressed. |
| `npm audit --package-lock-only` exited `1` with **4 dev-only vulnerabilities (2 High, 2 Moderate)**, all `fixAvailable: true`: `source-map-js@1.2.1` (High, `GHSA-68fv-2mgg-jv7q`), `vite@8.3.0` (High `GHSA-587h-7wmj-h5pm` plus 4 Moderate and 1 Low advisories), `@vitest/mocker@4.1.11` (Moderate, `GHSA-qxg6-89mg-rqv8`, `GHSA-xp26-3454-mjgp`), and direct `vitest@4.1.11` (Moderate). Locked `postcss@8.5.28` resolves `nanoid@3.3.19` via the `package.json` `nanoid` override. | Updating `vitest` to `^4.1.12` and running `npm audit fix` clears all 4 advisories without a breaking major upgrade; re-check whether the `nanoid` override can be dropped cleanly or must stay. |
| `npm run verify` exited `0` (`tsc --noEmit` clean; 3 Vitest files, 27/27 tests in 4.03s), but emitted `(node) [DEP0190] DeprecationWarning` on Windows from `scripts/run-npm.mjs:25` (`{ shell: true }` with args array). `npm run bdd:dry` exited `0` (1 hook, 4 scenarios, 11 steps in 0.32s). | Baseline is green; resolving `npm-cli.js` adjacent to `process.execPath` (with `cmd.exe` fallback without `shell: true`) will silence `DEP0190`. |
| Read-only `docker image inspect` on pinned Juice Shop (`bkimminich/juice-shop@sha256:e6814477...`) confirmed a distroless image (`User: "65532"`, `Entrypoint: ["/nodejs/bin/node"]`, no `Healthcheck`, no shell/`curl`). Read-only `docker image inspect` on pinned ZAP (`ghcr.io/zaproxy/zaproxy@sha256:8d387b1a...`) confirmed `bash` and `curl` are present (used by ZAP's own `HEALTHCHECK`). | Probing Juice Shop readiness inside the private Docker network via a short-lived throwaway container from the already-pinned `ZAP_IMAGE` requires zero new Docker images, avoids distroless binary assumptions, and proves real private-network DNS reachability before `zap-baseline.py` runs. |
| `scripts/run-scan.mjs` currently publishes `-p 3000:3000` (`0.0.0.0`) and calls `process.exit(1)` inside `try` at line 86 (bypassing `finally { teardown(); }`). `scripts/run-bdd.mjs` publishes `-p ${PORT}:3000` (`0.0.0.0`). `src/screenplay/target.ts:10` reads `process.env.JUICE_SHOP_URL` without validation. | Confirms `AG4-02` and `AG4-03` directly; all three containment and teardown fixes are straightforward and isolated. |
| `src/findings/zap-report.ts:50-64` maps unknown `riskdesc` to `'Informational'` and skips alerts missing `pluginid`/`alert`; `tests/verdict.test.ts:32-45` currently asserts this permissive behaviour. `scripts/check-findings.ts`, `scripts/build-pages.ts` (`main()`), and `scripts/run-scan.mjs` have zero negative-control tests (`DAST-C1`). | Tightening `zap-report.ts` is an explicit behavioural change from permissive fallback to fail-closed validation; the two legacy unit tests in `tests/verdict.test.ts` must be updated to assert `ZapReportValidationError`. |
| `reports/report.html` (generated by ZAP 2.17.0) contains a standard `<body>` tag at line 203 immediately before `<h1>...ZAP Scanning Report</h1>`. `scripts/build-pages.ts:128` copies `report.html` verbatim to `site/zap-report.html` without the mandatory framing banner. | Injecting a self-contained scoped `<style>` and `framingBanner(PINS)` right after `<body>` satisfies R1 and design note sections 1 and 8 without altering ZAP's table layout. |
| `.github/workflows/ci.yml:56` pins `actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02` (`v4.6.2`, tracked under dormant trigger `DAST-M2`). Sibling `gb.automation.smoketests.sudoku.poc/.github/workflows/dependency-audit.yml` provides the verified portfolio model and SHA-pinned `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9` (`v7`). | Modifying the CI upload step to retain failure artefacts explicitly triggers `DAST-M2`; upgrading to the verified v7 SHA discharges `DAST-M2` cleanly in the same PR. |
| Owner decisions settled prior to this child plan (`XPS-01 v1` and 2026-12-14 owner interview `A6` by Gary Brooks): `D1` (one consolidated maintenance child plan + PR; owner merges), `D2` (selective handover refresh after delivery), `D6` (weekly scheduled dependency-audit workflow modelled on Sudoku), and `A6` (reopen briefly under `DAST-M6`; fix all 4 audit advisories + CI audit + weekly workflow; remove host port publication in `run-scan.mjs`; promote `DAST-C1` + `zap-report.ts` guard + `run-scan.mjs` teardown fix; reconcile `AG4-05..AG4-09`). | Core design direction is settled; only two narrow execution choices (CI audit threshold and branch repeatability dispatch) remain for owner confirmation alongside full v1 approval. |

## Proposed design

### 1. Security containment and container lifecycle (`AG4-02`, `AG4-03`, `AG4-08`)

- **Zero host ports in `scripts/run-scan.mjs`:**
  - Remove `'-p', `${TARGET_PORT}:${TARGET_PORT}`` from the Juice Shop `docker run` invocation. The intentionally-vulnerable training container attaches only to the isolated user-defined bridge network `juice-shop-dast` (`CONTAINER = 'juice-shop-dast-target'`, `TARGET_URL = 'http://juice-shop-dast-target:3000'`, hard-coded and non-configurable).
  - Replace host-port `waitForReady(TARGET_PORT)` in `scripts/run-scan.mjs` with `waitForContainerReady(network, targetUrl, containerName, timeoutMs)` in `scripts/docker-utils.mjs`.
  - **Private-network readiness probe design (alternatives compared):**
    - *Selected approach (Option A):* Run one bounded throwaway container from the already digest-pinned `ZAP_IMAGE` on `--network ${network}` with `--rm`, invoking `bash -c 'for i in $(seq 1 60); do curl --silent --output /dev/null --fail --max-time 5 "$1" && exit 0; sleep 3; done; exit 1' _ <targetUrl>` (with Node `spawnSync` timeout `timeoutMs + 10_000`). If the probe fails, inspect `docker inspect -f '{{.State.Running}}' ${containerName}` so a crashed Juice Shop container reports a clear diagnostic. *Trade-off:* Adds ~1 second container startup overhead once per scan, in exchange for zero new Docker images, zero distroless binary assumptions, and positive proof that private-network DNS (`juice-shop-dast-target:3000`) resolves from the exact scanner image before `zap-baseline.py` launches.
    - *Rejected alternative (Option B):* `docker exec <container> /nodejs/bin/node -e "..."` inside the Juice Shop container. Couples the script to distroless internal binary layout (`/nodejs/bin/node`) and does not exercise bridge-network DNS resolution.
    - *Rejected alternative (Option C):* Pull a third utility image (such as `curlimages/curl` or `alpine`). Introduces a new digest pin, supply-chain review burden, and `registry.yml` Docker inventory entry for no benefit.
- **Loopback-only BDD container and validated `JUICE_SHOP_URL`:**
  - In `scripts/run-bdd.mjs`, bind `-p 127.0.0.1:${PORT}:3000` (never `0.0.0.0`), probe `http://127.0.0.1:${PORT}/` via updated `waitForReady(port)` (using `AbortSignal.timeout(5_000)`), and pass `JUICE_SHOP_URL: 'http://127.0.0.1:${PORT}'` to Cucumber. Using explicit `127.0.0.1` avoids dual-stack IPv6 `::1` vs IPv4 `127.0.0.1` mismatch when Docker publishes on IPv4 loopback.
  - Validate `JUICE_SHOP_PORT` in `scripts/docker-utils.mjs` (`getJuiceShopPort()`) with strict unsigned integer parsing and range `1..65535` (throwing clearly on invalid values rather than silently falling back). Derive the BDD container name as `juice-shop-bdd-target` for default port `3000` and `juice-shop-bdd-target-${PORT}` when a custom port is set so parallel local BDD runs do not collide.
  - In `src/screenplay/target.ts`, export `resolveTargetBaseUrl(rawUrl?: string): string` and assign `export const TARGET_BASE_URL = resolveTargetBaseUrl(process.env.JUICE_SHOP_URL);`. Rules:
    - Defaults to `'http://127.0.0.1:3000'` when `rawUrl` is `undefined` or empty.
    - Parses via `new URL(candidate)`.
    - Accepts only `protocol === 'http:'` and `hostname` in `new Set(['localhost', '127.0.0.1', '[::1]'])`.
    - Rejects non-empty `username`/`password`, non-empty `search`/`hash`, and non-root `pathname` (accepting only `''` or `'/'`), normalising by stripping any trailing slash.
    - Throws a clear `Error` synchronously on any violation so active exploit tasks can never aim outward.
- **Fail-safe teardown, error diagnostics, and signal handling:**
  - Refactor `scripts/run-scan.mjs` to export `runScan(deps?)` (with `scripts/run-scan.d.mts` for strict TypeScript imports) and guard CLI execution via `fileURLToPath(import.meta.url)`.
  - Inside `runScan()`: track `let failed = false` inside `try { ... } catch (err) { failed = true; ... } finally { teardown(); }`, inspect `zap.error` explicitly, verify both `reports/report.json` and `reports/report.html` exist and have non-zero size, and return exit code `failed ? 1 : 0` without calling `process.exit()` inside `try`.
  - Register idempotent `SIGINT` and `SIGTERM` listeners in `scripts/run-scan.mjs` and `scripts/run-bdd.mjs` that invoke `teardown()` once before exiting with signal-appropriate status (`130` / `143`).
  - Keep `-u root` on the ephemeral ZAP container in `scripts/run-scan.mjs` with an explanatory comment: ZAP's container user (`uid 1000`) differs from the GitHub Actions runner user (`uid 1001`) and requires writable `/home/zap/.ZAP` plus `/zap/wrk`; changing container UID risks Linux CI permission breakage without an upstream ZAP image change, while the container is `--rm` discarded immediately and writes only inside gitignored `reports/`.
  - Add `AbortSignal.timeout(15_000)` to `fetch()` in `src/screenplay/call-juice-shop.ts` (respecting any caller-provided `init.signal`) and `features/support/hooks.ts`.

### 2. Fail-closed ZAP report validation and `DAST-C1` CLI negative controls (`AG4-04`)

- **Strict parser in `src/findings/zap-report.ts`:**
  - Export `ZapReportValidationError extends Error`, `parseZapReport(raw: unknown): ZapReport`, and `parseZapReportJson(jsonText: string): ZapReport`.
  - Validation contract:
    - Reject empty/unparseable JSON text, `null`, primitives, arrays, or root objects whose `site` property is missing or not an array (`Array.isArray(raw.site)`).
    - Validate each entry in `site` is a non-null plain object whose `alerts` property (when defined) is an array.
    - Validate each alert is a non-null plain object with non-empty string `pluginid`, non-empty string `alert`, and non-empty string `riskdesc` whose first whitespace-delimited token is a recognised `RiskBand` (`Informational`, `Low`, `Medium`, `High`, `Critical`).
    - Tolerate unrelated upstream ZAP fields (`@version`, `generated`, `instances`, `desc`, `solution`, `count`) so real ZAP 2.17.0 reports remain compatible.
  - Keep `normalise(report)` validating the same alert invariants (calling strict `parseRiskBand()` and throwing `ZapReportValidationError` on missing `pluginid`/`alert` or unknown `riskdesc`) so direct callers of `evaluate()` or `normalise()` also fail closed.
  - Preserve genuine `Informational` findings as non-gating in `gatingOnly()`, maintaining the design note section 4 contract (plugin 10049 instability stays outside the gate).
  - Update the two legacy permissive tests in `tests/verdict.test.ts` (lines 32-45) to assert `ZapReportValidationError` on unrecognised `riskdesc` and missing `pluginid`/`alert`, and add tests for `null`, non-object JSON, missing `site`, and non-array `alerts`.
- **Testable CLI entry points (`DAST-C1`):**
  - `scripts/check-findings.ts`: export `runCheckFindings(options?)` accepting injectable `reportPath`, `log`, and `error`, returning exit code `0 | 1`. Catch missing file, read errors, and `ZapReportValidationError`, writing crisp diagnostics to `error` and returning `1` (never an unhandled stack trace). Guard top-level execution so Vitest can import it safely.
  - `scripts/build-pages.ts`: export `runBuildPages(options?)` accepting injectable `reportsDir`, `siteDir`, `now`, `log`, and `error`, returning exit code `0 | 1`. Use `parseZapReportJson()`, evaluate the verdict once (passing the verdict or reusing `renderIndex`), refuse to write `site/` when `report.json` or `report.html` is missing, empty, invalid JSON, schema-invalid, or FAIL verdict.
  - `scripts/run-scan.mjs`: export `runScan(deps?)` with injectable Docker commands, readiness probe, ZAP runner, filesystem checks, and teardown spy; test missing `report.json`, missing `report.html`, empty report file, and `zap.error` spawn failure, proving exit code `1` AND unconditional `teardown()` execution.
  - Add `tests/cli-negative-controls.test.ts` covering both in-process `runCheckFindings` / `runBuildPages` / `runScan` negative controls and real subprocess execution of `scripts/check-findings.ts` and `scripts/build-pages.ts` against temporary missing/empty/corrupt report fixtures to prove real non-zero process exits.

### 3. Direct `zap-report.html` framing and CI failure-artefact retention (`AG4-05`, `DAST-M2`)

- **Framed `site/zap-report.html`:**
  - In `scripts/build-pages.ts`, extend `esc()` to escape `"` (`&quot;`) and `'` (`&#39;`), and export `wrapZapHtmlReport(rawHtml: string, pins: typeof PINS): string`.
  - `wrapZapHtmlReport()` rejects empty HTML, injects a scoped `.dast-framing` banner `<style>` block and `framingBanner(pins)` (including a return link to `./` summary page) immediately after the opening `<body...>` tag (case-insensitive match `/<body[^>]*>/i`, falling back to prepending if absent).
  - Replace `copyFileSync(htmlPath, resolve(SITE, 'zap-report.html'))` with `writeFileSync(resolve(SITE, 'zap-report.html'), wrapZapHtmlReport(rawHtml, PINS))`.
  - Add unit tests in `tests/build-pages.test.ts` asserting `wrapZapHtmlReport()` embeds the mandatory training-target framing text and both pinned versions, and verifying raw un-wrapped ZAP HTML fails that check.
- **CI workflows (`AG4-01`, `AG4-05`, `DAST-M2`, `D6`):**
  - `.github/workflows/ci.yml`:
    - Add workflow-level `concurrency`: `group: ci-${{ github.ref }}`, `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}` (keeps `deploy-pages` concurrency safe while preventing duplicate PR runs).
    - Add `npm audit` step in `verify` job (recommended `--audit-level=high`; see owner decision below).
    - Change `Upload raw ZAP report (JSON + HTML)` in `dast` job to `if: ${{ !cancelled() && hashFiles('reports/**') != '' }}` and upgrade `actions/upload-artifact` from `ea165f8d65b6e75b540449e92b4886f43607fa02` (`v4.6.2`) to `cf430e030ddbb5b0abf93d22962f4752f3646cd9` (`v7`, verified in Sudoku), discharging dormant trigger `DAST-M2` and removing the Node 20 runtime deprecation annotation.
    - Keep `Build labelled Pages site` and `Upload Pages artifact` explicitly gated on `success() && github.event_name == 'push' && github.ref == 'refs/heads/main'` so failed scans never publish to Pages.
  - `.github/workflows/dast-repeatability.yml`:
    - Add `concurrency` (`group: repeatability-${{ github.ref }}`, `cancel-in-progress: false`).
    - Guard summary step with `if: ${{ always() && hashFiles('repeatability-reports/summary.json') != '' }}`.
    - Add `Upload repeatability evidence` step with `if: ${{ !cancelled() && hashFiles('repeatability-reports/**') != '' }}` using `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9` (`v7`), `retention-days: 7`.
  - `.github/workflows/dependency-audit.yml` (new, modelled on Sudoku per `D6`):
    - Triggers: `schedule` (`cron: '0 6 * * 1'`, Mondays 06:00 UTC), `workflow_dispatch`, and `pull_request` on `paths: ['.github/workflows/dependency-audit.yml', 'package.json', 'package-lock.json']`.
    - Permissions: `contents: read` (strictly read-only, no Pages job/permissions).
    - Concurrency: `group: dependency-audit-${{ github.ref }}`, `cancel-in-progress: false`.
    - Single job `audit` (`ubuntu-latest`, `timeout-minutes: 10`), SHA-pinned `actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09` (`v5.1.0`), `actions/setup-node@a0853c24544627f65ddf259abe73b1d18a591444` (`v5.0.0`, Node 24, `cache: npm`), `npm ci`, run `npm audit --audit-level=moderate` while capturing `audit-report.json` (`npm audit --json > audit-report.json || true` followed by gating `npm audit --audit-level=moderate` so evidence is always captured even on failure), and upload `audit-report.json` with `if: always()`, `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9` (`v7`), `if-no-files-found: error`, `retention-days: 7`.

### 4. BDD Scenario 3 strengthening, static hygiene, and documentation reconciliation (`AG4-06` to `AG4-09`)

- **Scenario 3 and verdict scope accuracy (`AG4-06`, `AG4-08`):**
  - Update `src/findings/verdict.ts:75-77` to remove `(SQLi/XSS)` and state truthfully that active exploitation (SQL-injection login bypass, sensitive-file exposure, poison-null-byte filter bypass, and broken access control / IDOR) is proven by the BDD confirmation scenarios, not by the passive scan.
  - During implementation, probe `/ftp/coupons_2013.md.bak` (without null byte) and `/ftp/coupons_2013.md.bak%2500.md` against the live pinned Juice Shop 20.1.1 container first (honouring design note section 6: verify against the pinned image before claiming). Strengthen Scenario 3 in `features/exploits.feature`, `features/steps/exploit.steps.ts`, and `src/screenplay/exploits.ts` to confirm:
    1. direct `/ftp/coupons_2013.md.bak` is rejected with HTTP `403` (proving the extension filter is active);
    2. `/ftp/coupons_2013.md.bak%2500.md` returns HTTP `200` and contains verified backup file content (not an Angular HTML shell).
  - Replace fixed `TheInjectionYieldedAdminSession` in `src/screenplay/exploits.ts` with parameterised `theInjectionYieldedSessionFor(email: string)` (preserving or updating callers in `features/steps/exploit.steps.ts` and removing the hard-coded `assert.equal(email, 'admin@juice-sh.op')`).
- **Single source of truth and static checks (`AG4-07`, `AG4-08`):**
  - Expand `tsconfig.json` `include` to `["src/**/*.ts", "tests/**/*.ts", "scripts/**/*.ts", "features/**/*.ts"]`.
  - Extract pinned image metadata into `scripts/pins.mjs` (plus `scripts/pins.d.mts`) exporting `PINS`, `JUICE_SHOP_IMAGE`, and `ZAP_IMAGE`, imported by both `scripts/docker-utils.mjs` and `src/findings/expected-classes.ts` (re-exporting `PINS` from `expected-classes.ts` so existing imports remain unchanged). Add a unit test asserting digest syntax and single-source parity.
  - Replace `scripts/run-repeatability-probe.mjs` with `scripts/run-repeatability-probe.ts` (updated in `package.json` `"scan:repeatability": "tsx scripts/run-repeatability-probe.ts"`), importing `parseZapReportJson`, `normalise`, `gatingOnly`, and `classKey` directly from `../src/findings/zap-report.js`, and writing `summary.json` (with `result: 'FAIL'`) on partial failure so CI preserves failure diagnostics.
  - Update `scripts/run-npm.mjs` Windows fallback (when `npm_execpath` is unset): check `existsSync(join(dirname(execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js'))` and spawn `execPath` with `[npmCli, ...args]` and no shell; if absent, invoke `cmd.exe` with `['/d', '/s', '/c', 'npm', ...args]` and no `shell: true`, eliminating Node 24's `[DEP0190]` warning. Update `tests/run-npm.test.ts` to verify both Windows paths and assert zero `DEP0190` stderr warning on real spawn.
  - Update `package.json` to add `"license": "MIT"` and align `"engines": { "node": "^24.0.0" }` (matching CI `node-version: 24`, README "Requires Docker and Node 24", `@cucumber/cucumber@13.2.1` `22 || 24 || >=26`, and `vitest@4.x`).
- **Documentation reconciliation (`AG4-09`):**
  - Append a dated **"Current delivered state (amendment, 2026-12-15)"** section to `docs/dast-lane-design.md` (preserving all v0.1 history intact) documenting the delivered BDD suite (including why IDOR replaced XSS), gitignored `reports/` + CI failure-artefact retention + framed `zap-report.html`, zero-host-port private-network scan readiness, loopback-only BDD containment, `npm run verify` composition (typecheck + Vitest, no separate linter), CI + weekly audit workflows, and completed Phases 0-5 + DAST-M3..M6.
  - Clean up `README.md` (remove leftover PR prose on line 47, update line 120 to state MIT and link the root `LICENSE` file, note `dependency-audit.yml` and zero-host-port scan isolation).
  - Fix stale token-sharing comment on line 2 of `cucumber.mjs`.
  - Update `docs/backlog.md` to v16 on opening `DAST-M6` (reconciling header test count and audit state, promoting `DAST-C1`, recording `DAST-M2` activation, setting status to `Active`), and to v17 post-merge to close `DAST-M6` and return to `Resting`.

### Risks and mitigations

| Risk | Mitigation |
|---|---|
| Private-network readiness probe using `ZAP_IMAGE` fails or behaves differently between Windows Docker Desktop and Linux CI. | Verify locally on Windows Docker Desktop (`npm run dast`) AND on GitHub Actions `ubuntu-latest` (`ci.yml` + optional branch `dast-repeatability.yml`) before requesting merge. |
| `npm audit fix` introduces an unexpected `vitest` / `vite` regression or removes the `nanoid` override prematurely. | Keep dependency updates in an isolated commit; re-check `npm audit` and `package-lock.json` `nanoid` resolution explicitly; run `npm run verify` and `npm run bdd:dry` immediately after lockfile regeneration. |
| Stricter `parseZapReport()` rejects a valid field shape emitted by live ZAP 2.17.0. | Validate against both committed Phase 0 fixtures (`zap-baseline-run1.json`, `zap-baseline-run3-fresh.json`) AND a fresh live ZAP 2.17.0 scan report during implementation, allowing extra upstream ZAP properties while strictly validating `site`, `alerts`, `pluginid`, `alert`, and `riskdesc`. |
| Changing `site/zap-report.html` breaks ZAP's built-in inline CSS or JavaScript toggles. | Use a uniquely prefixed `.dast-framing` CSS class injected inside a minimal `<style>` tag without touching ZAP's existing `<style>`, `<script>`, or DOM IDs; inspect rendered HTML locally and on live Pages after merge. |

## Steps

1. **Confirm scope, boundaries, and owner approval (gate before coding):**
   - Preserve the non-negotiable OWASP Juice Shop training-target framing (`R1`), digest-pinned images (`DAST-M1` dormant), passive-only ZAP scan (`D2.2a`), and hard-coded private-network scan target (design note section 7).
   - Once Gary Brooks explicitly approves `DAST-M6` v1 (including answers to the two residual decisions below), create branch `maint/dast-m6-security-boundary-audit-and-gates` from `main` (`479691f`), record the owner's verbatim authorisation in this plan (`status: approved`, quoted UTC approval date, `approved-by`, `merge-authority`), update `docs/implementation-plans/_index.md`, update `docs/backlog.md` to v16 (reopening `DAST-M6`, promoting `DAST-C1`, activating `DAST-M2`), and commit these planning/backlog records **first** before modifying any code or dependencies.
2. **Remediate dev dependencies and lockfile (`AG4-01`, isolated commit):**
   - Update `package.json`: bump `vitest` to `^4.1.12`, add `"license": "MIT"`, set `"engines": { "node": "^24.0.0" }`, and update `"scan:repeatability": "tsx scripts/run-repeatability-probe.ts"` (when Step 5 lands, or keep metadata in this commit and script command in Step 5).
   - Run `npm audit fix` (and inspect whether `"overrides": { "nanoid": "^3.3.18" }` is still needed against refreshed `postcss`). Verify `npm audit` exits `0` (`found 0 vulnerabilities`) and `npm ci && npm run verify && npm run bdd:dry` pass.
3. **Harden security boundary, single-source pins, and container teardown (`AG4-02`, `AG4-03`, `AG4-07`, `AG4-08`):**
   - Create `scripts/pins.mjs` and `scripts/pins.d.mts` holding the exact existing SHA-256 digests and versions for Juice Shop `20.1.1` and ZAP `2.17.0`; import from both `scripts/docker-utils.mjs` and `src/findings/expected-classes.ts`.
   - Update `scripts/docker-utils.mjs`: add `waitForContainerReady()` (using pinned `ZAP_IMAGE` + `curl` inside the private Docker network), tighten `getJuiceShopPort()` (`1..65535` integer validation), update `waitForReady()` to probe `http://127.0.0.1:${port}/` with `AbortSignal.timeout(5_000)`, and surface Docker stderr on failures.
   - Update `scripts/run-scan.mjs` (and add `scripts/run-scan.d.mts`): remove `-p 3000:3000`, call `waitForContainerReady()`, export `runScan(deps?)`, remove `process.exit(1)` inside `try`, inspect `zap.error`, check non-empty report files, run `teardown()` unconditionally in `finally`, and install `SIGINT`/`SIGTERM` handlers.
   - Update `scripts/run-bdd.mjs`: bind `-p 127.0.0.1:${PORT}:3000`, pass `JUICE_SHOP_URL=http://127.0.0.1:${PORT}`, scope container name when a custom port is set, and install `SIGINT`/`SIGTERM` handlers.
   - Update `src/screenplay/target.ts` (`resolveTargetBaseUrl()` loopback-only `http:` guard), `src/screenplay/call-juice-shop.ts` (`AbortSignal.timeout(15_000)`), and `features/support/hooks.ts` (`AbortSignal.timeout(15_000)`).
4. **Harden ZAP report parsing, `DAST-C1` CLI gates, and `zap-report.html` framing (`AG4-04`, `AG4-05`):**
   - Update `src/findings/zap-report.ts` with `ZapReportValidationError`, `parseZapReport()`, `parseZapReportJson()`, and strict `normalise()` / `parseRiskBand()`.
   - Update `src/findings/verdict.ts` to fix the inaccurate `SQLi/XSS` scope line (`AG4-06`).
   - Refactor `scripts/check-findings.ts` (`runCheckFindings()`) and `scripts/build-pages.ts` (`runBuildPages()`, hardened `esc()`, `wrapZapHtmlReport()` injecting `framingBanner(PINS)` into `site/zap-report.html`).
5. **Strengthen Scenario 3, expand static checking, migrate probe, and fix Windows `DEP0190` (`AG4-06`, `AG4-07`, `AG4-08`):**
   - Run a live pinned Juice Shop 20.1.1 check against `/ftp/coupons_2013.md.bak` (expect 403) and `/ftp/coupons_2013.md.bak%2500.md` (expect 200 + verified backup text), then update `src/screenplay/exploits.ts`, `features/exploits.feature`, and `features/steps/exploit.steps.ts` (including parameterised `theInjectionYieldedSessionFor(email)`).
   - Expand `tsconfig.json` `include` to `["src/**/*.ts", "tests/**/*.ts", "scripts/**/*.ts", "features/**/*.ts"]`.
   - Replace `scripts/run-repeatability-probe.mjs` with `scripts/run-repeatability-probe.ts` (sharing `src/findings/zap-report.ts` and writing partial `summary.json` on failure) and update `package.json` `"scan:repeatability"`.
   - Update `scripts/run-npm.mjs` and `scripts/run-npm.d.mts` to eliminate `{ shell: true }` / `DEP0190` on Windows.
   - Add/update unit tests: `tests/verdict.test.ts`, `tests/build-pages.test.ts`, `tests/run-npm.test.ts`, `tests/target.test.ts`, `tests/pins.test.ts`, and `tests/cli-negative-controls.test.ts`.
6. **Update CI workflows and reconcile documentation (`AG4-01`, `AG4-05`, `DAST-M2`, `D6`, `AG4-09`):**
   - Update `.github/workflows/ci.yml` (workflow concurrency, `npm audit` step, failure-retaining raw report upload with SHA-pinned `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9` v7, strict success-only `main` Pages build/deploy).
   - Update `.github/workflows/dast-repeatability.yml` (concurrency, `if: always()` guarded summary, failure-retaining `repeatability-reports/` upload with `actions/upload-artifact` v7 SHA).
   - Create `.github/workflows/dependency-audit.yml` (weekly Mondays 06:00 UTC, `workflow_dispatch`, PR path filter, `contents: read`, SHA-pinned actions, `npm audit --audit-level=moderate` + `if: always()` JSON artefact upload).
   - Append the dated "Current delivered state" amendment to `docs/dast-lane-design.md`; clean up `README.md` (lines 47 and 120, workflow summary) and `cucumber.mjs` (line 2).
7. **Run full verification, open PR, and reconcile post-merge records:**
   - Execute all local Docker-free and Docker-backed verification checks below, push the branch, open one consolidated draft/review PR against `main`, confirm all PR CI checks (`ci` and `Dependency audit`) plus any authorised branch `DAST repeatability probe` pass green, and stop for owner merge authority.
   - After the owner merges and post-merge `main` CI + live Pages (`/`, `/zap-report.html`) are verified HTTP 200 with framing banners, open a small follow-up closure PR adding `docs/implementation-logs/2026-12-XX_dast-m6-security-boundary-audit-and-gates.md`, appending `Outcome` to this plan, updating `_index.md` (`implemented`), and updating `docs/backlog.md` to v17 (`Resting`, 0 open items). Follow with separate external PRs for paired handover `v6` (`test-automation-portfolio` root) and `registry.yml` sync (`portfolio-prompts`).

## Verification

### Local Docker-free checks (must all pass on Windows Node 24)

- `npm audit`: exit `0`, `found 0 vulnerabilities`.
- `npm run verify`: exit `0`; `npx tsc --noEmit --listFilesOnly` confirms `src/`, `tests/`, `scripts/`, and `features/` `.ts` files are all typechecked; Vitest passes all existing and new tests with **zero `[DEP0190]` stderr warnings**.
- `npm run bdd:dry`: exit `0`; all hooks, scenarios, and steps bind cleanly with zero undefined/ambiguous steps.

### Local Docker-backed checks (against pinned Juice Shop 20.1.1 + ZAP 2.17.0)

- Check local Docker storage capacity per `AGENTS.md` (identify host with `$env:COMPUTERNAME` and inspect the Docker data drive) before booting containers.
- `npm run dast`: exit `0`; verify during container run (`docker port juice-shop-dast-target`) that **zero host ports are published**; verify `scan:verdict` reports PASS with all 7 expected classes and no XSS overclaim; confirm `docker ps -a` and `docker network ls` show zero leftover `juice-shop-dast-target` container or `juice-shop-dast` network afterwards.
- `npm run bdd`: exit `0`; verify `docker port` shows `127.0.0.1:3000` only; all 4 scenarios pass including Scenario 3's 403 non-bypass control and verified backup-content assertion; zero leftover `juice-shop-bdd-target` container.
- `npm run pages:build`: exit `0`; verify both `site/index.html` and `site/zap-report.html` contain the mandatory training-target framing banner and both pinned versions (`20.1.1` and `2.17.0`).

### Isolated GitHub Actions CI and post-merge checks

- PR `ci` workflow: `Verify (typecheck + unit + audit)` and `Scan + confirm (Juice Shop + ZAP)` pass on first attempt without reruns; `zap-report` artefact uploads cleanly with zero Node 20 `upload-artifact` deprecation annotation.
- PR `Dependency audit` workflow (triggered by `.github/workflows/dependency-audit.yml` + `package-lock.json` changes): exits `0` and uploads `audit-report.json`.
- If authorised by the owner (Decision 2 below): one manual dispatch of `DAST repeatability probe` on the PR branch passes 3/3 fresh-container scans with identical 7-class gating sets, passes BDD, uploads `repeatability-reports/`, and writes the job summary.
- Post-merge on `main`: exact-merge `ci` deploys GitHub Pages; live `https://gbrooks1970.github.io/juice-shop-dast-automation/` and `https://gbrooks1970.github.io/juice-shop-dast-automation/zap-report.html` both return HTTP 200 and display the mandatory framing banner with pinned versions `20.1.1` and `2.17.0`.
- Any blocked or skipped check (for example if local Docker is unavailable) must be recorded explicitly rather than rounded up to a pass.

### Mandatory failing negative controls (each MUST fail as specified)

| Control | Fault / invalid input | Required failing outcome |
|---|---|---|
| Loopback URL guard (`AG4-02`) | Pass `https://example.com`, `http://example.com:3000`, `http://0.0.0.0:3000`, `http://192.168.1.10:3000`, `http://user:pass@localhost:3000`, or `not-a-url` to `resolveTargetBaseUrl()`. | Must throw synchronously on every non-loopback, non-`http:`, credential-bearing, or malformed URL. |
| Malformed ZAP alert guard (`AG4-04`) | Pass `{ site: [{ alerts: [{ pluginid: '99999', alert: 'Odd', riskdesc: 'Bogus (High)' }] }] }`, alert missing `pluginid`, alert missing `alert`, `null`, `{}`, or `{ site: 'bad' }` to `parseZapReport()` / `normalise()`. | Must throw `ZapReportValidationError` (never downgrade to `Informational` or silently skip). |
| `scripts/check-findings.ts` (`DAST-C1`) | Invoke `runCheckFindings()` (and real subprocess) against missing `report.json`, 0-byte file, invalid JSON, malformed alert, and failing-verdict report. | Must return exit code `1` with clear `stderr` diagnostic in every case. |
| `scripts/build-pages.ts` (`DAST-C1`) | Invoke `runBuildPages()` (and real subprocess) against missing `report.json`, missing `report.html`, empty `report.json`, unparseable JSON, empty `report.html`, and failing-verdict report. | Must return exit code `1` and must NOT write `site/index.html` or `site/zap-report.html`. |
| `scripts/run-scan.mjs` teardown (`AG4-03`, `DAST-C1`) | Invoke `runScan()` with mocked ZAP runner returning exit `2` without writing `report.json` or `report.html`, and again with `zap.error = new Error('ENOENT')`. | Must return exit code `1` AND invoke `teardown()` in `finally` on every failure path. |
| Direct `zap-report.html` framing (`AG4-05`) | Assert the mandatory training-target framing predicate against raw un-wrapped ZAP HTML (without `wrapZapHtmlReport()`). | Raw HTML must fail the framing assertion; `wrapZapHtmlReport(rawHtml, PINS)` must pass it. |
| BDD Scenario 3 pre-bypass control (`AG4-06`) | Request `/ftp/coupons_2013.md.bak` directly without `%2500.md` against pinned Juice Shop 20.1.1. | Target must reject direct access with HTTP `403` (proving the filter exists before the poison-null-byte bypass returns `200` with backup content). |
| Invalid `JUICE_SHOP_PORT` (`AG4-08`) | Pass `0`, `-1`, `65536`, `abc`, or `3000abc` to `getJuiceShopPort()`. | Must throw a validation error rather than accepting an invalid port. |

## Delivery and rollback

- **Repository and branch:** `juice-shop-dast-automation`, single topic branch `maint/dast-m6-security-boundary-audit-and-gates` from `main` (`479691f`).
- **Commit discipline:**
  1. Approved plan (`docs/implementation-plans/2026-12-15_dast-m6-security-boundary-audit-and-gates.md`), `_index.md`, and `docs/backlog.md` v16 (committed first before code).
  2. Dependency remediation (`package.json`, `package-lock.json`) isolated for clean rollback.
  3. Containment, pins, and teardown changes.
  4. Fail-closed parser, `DAST-C1` CLI gates, `zap-report.html` framing, Scenario 3, `tsconfig.json`, probe migration, `run-npm.mjs`, and unit tests.
  5. CI workflows (`.github/workflows/ci.yml`, `dast-repeatability.yml`, `dependency-audit.yml`) and documentation updates (`docs/dast-lane-design.md`, `README.md`, `cucumber.mjs`).
- **PR boundary and merge authority:** One consolidated draft/review PR against `main`. **Owner (Gary Brooks) authorises every merge explicitly**; no autonomous merging.
- **Post-merge follow-up PRs (separate repositories / separate PRs):**
  - `juice-shop-dast-automation` closure PR: immutable `docs/implementation-logs/2026-12-XX_dast-m6-security-boundary-audit-and-gates.md`, appended `Outcome` in this plan, `_index.md` updated to `implemented`, and `docs/backlog.md` v17 returning status to `Resting` (0 open items).
  - `test-automation-portfolio` root repo PR (`D2`): paired handover `session-notes/juice-shop-dast-automation_session-notes_v6_<UTC>.{md,html}` plus regenerated `session-notes/manifest.json`.
  - `portfolio-prompts` repo PR: refresh `registry.yml` metadata for `juice-shop-dast-automation` (final unit test count, handover v6, updated status notes) and re-render `README.md`.
- **Rollback:**
  - Before merge: close or reset the unmerged PR branch (`main` remains untouched at `479691f`).
  - After merge: revert the merge commit on a clean revert branch (`git revert -m 1 <merge-sha>`) via PR, or revert only Commit 2 (`package.json` + `package-lock.json`) if a dependency regression appears in isolation. Verify recovery with `npm ci && npm run verify && npm run bdd:dry`, full `ci` workflow green on `main`, and HTTP 200 on live GitHub Pages (`/` and `/zap-report.html`) with valid framing. Preserve this plan and append reversal details to `Outcome`.

## Decisions put to the owner

### Already settled by owner (`XPS-01 v1` and 2026-12-14 interview `A6`, Gary Brooks)

  - **Lifecycle (`A6.1`):** Reopen briefly from `resting` to `active` under `DAST-M6` for one consolidated Tranche 1 maintenance plan and PR (`D1`), then return to `resting` after verified delivery; owner merges all PRs; selective handover refresh (`D2`) follows delivery.
  - **Audit remediation and schedule (`A6.2`, `D6`):** Fix all 4 dev-only `npm audit` vulnerabilities, add a CI audit check, and add a uniform weekly scheduled dependency-audit workflow modelled on Sudoku.
  - **Scan container isolation (`A6.3`):** Remove host port publication completely from `scripts/run-scan.mjs` and probe Juice Shop readiness strictly inside the private Docker network.
  - **Fail-closed gates (`A6.4`):** Promote and implement `DAST-C1`, add the `zap-report.ts` malformed-alert guard, and fix `scripts/run-scan.mjs` container/network teardown with mandatory failing negative controls.
  - **Remaining findings (`A6.5`):** Reconcile `AG4-05` to `AG4-09` (including framed `site/zap-report.html`, CI failure-artefact retention + `DAST-M2`, Scenario 3 strengthening, `tsconfig.json`/pins/probe/Windows hygiene, and a dated "Current delivered state" amendment in `docs/dast-lane-design.md`).

### Residual decisions requiring owner confirmation alongside `DAST-M6` v1 approval

| Decision | Options | Recommended | Owner's answer |
|---|---|---|---|
| **M6-D1: `npm audit` failure threshold in PR `ci.yml` vs weekly `dependency-audit.yml`** | (a) `--audit-level=high` in PR `ci.yml` (`verify` job) and `--audit-level=moderate` in weekly `.github/workflows/dependency-audit.yml` (with JSON artefact uploaded `if: always()`); (b) `--audit-level=moderate` in both `ci.yml` and `dependency-audit.yml`. | **(a)** Blocks High/Critical immediately on every PR while preventing an unrelated newly-published moderate dev advisory from wedging a PR, and still catches Moderate+ every Monday. | **(a)** Approved by Gary Brooks on 2026-12-16 (`--audit-level=high` in PR `ci.yml`; `--audit-level=moderate` in weekly `dependency-audit.yml` with `audit-report.json` uploaded `if: always()`). |
| **M6-D2: One-time branch dispatch of `DAST repeatability probe` (`README.md` routine-authority rule)** | (a) Authorise one manual dispatch of `.github/workflows/dast-repeatability.yml` on the `DAST-M6` PR branch before merge (proves 3/3 identical fresh-container passive scans on Linux after the zero-host-port readiness probe and probe parser changes); (b) Rely on PR `ci.yml` (1 fresh scan + BDD) plus local Docker runs only and skip repeatability dispatch. | **(a)** One-time branch dispatch directly verifies the new private-network readiness probe and shared TypeScript parser across 3 fresh Linux containers before merge. | **(a)** Approved by Gary Brooks on 2026-12-16 (one manual branch dispatch of `.github/workflows/dast-repeatability.yml` authorised on the `DAST-M6` PR branch before merge). |
| **M6-D3: Explicit approval of `DAST-M6` plan v1** | (a) Approve `DAST-M6` v1 (with answers to `M6-D1` and `M6-D2`) to proceed to branch creation, approval commit, and implementation; (b) Request revisions (saved as linked `_v2.md`); (c) Decline or defer. | **(a)** Approve `DAST-M6` v1 with `(a)` on `M6-D1` and `M6-D2`. | **(a)** Approved by Gary Brooks on 2026-12-16 (`DAST-M6` v1 approved with `(a)` on `M6-D1` and `M6-D2`). |

## Owner authorisation

  - **Owner:** Gary Brooks
  - **Approval date (UTC):** 2026-12-16
  - **Approved artefact:** `DAST-M6` implementation plan `version: 1` (`docs/implementation-plans/2026-12-15_dast-m6-security-boundary-audit-and-gates.md`), including settled direction `A6` and recommended local options `M6-D1 (a)`, `M6-D2 (a)`, and `M6-D3 (a)`.
  - **Verbatim decision:**

> Approve REVIEWS-INDEX-RULE v1 and all 7 Tranche 1 child plans

  - **Separate authorities:**
    - One manual dispatch of `.github/workflows/dast-repeatability.yml` on branch `maint/dast-m6-security-boundary-audit-and-gates` is authorised under `M6-D2 (a)` prior to merge.
    - Merge authority remains with the owner (`merge-authority: owner`); a separate explicit owner decision is required before merging the PR.
    - Any material deviation from `version: 1` requires saving a linked `_v2.md` plan and pausing for fresh approval.

## Outcome

Delivered and verified on 2026-12-21:

  - **Merged PR:** [PR #18](https://github.com/GBrooks1970/juice-shop-dast-automation/pull/18) merged to `main` by owner Gary Brooks at `ea2e85a0ee983feab517237a242ec4b5fb61598a` (`ea2e85a`).
  - **Pre-merge authorised repeatability proof (`M6-D2 (a)`):** Dispatched `DAST repeatability probe` run [`50673377795`](https://github.com/GBrooks1970/juice-shop-dast-automation/actions/runs/50673377795) passed (`3/3` fresh-container scans identical + `4` BDD exploit confirmations).
  - **Exact-merge `main` CI and Pages:** Run [`50840765196`](https://github.com/GBrooks1970/juice-shop-dast-automation/actions/runs/50840765196) passed (`ci` + GitHub Pages deploy `success`).
  - **Live GitHub Pages verification:** `https://gbrooks1970.github.io/juice-shop-dast-automation/` returned HTTP `200`, and `/zap-report.html` returned HTTP `200` with the mandatory training-target framing banner injected.
  - **Verification counts:** `79` unit tests (including `DAST-C1` CLI negative controls) + `4` BDD exploit-confirmation scenarios; `0` `npm audit` vulnerabilities; `DAST-M2` discharged (`actions/upload-artifact` upgraded to SHA-pinned v7); weekly `.github/workflows/dependency-audit.yml` active; project transitions back to `Resting` (`docs/backlog.md` v17).
  - **Delivery records:** [`docs/implementation-logs/2026-12-20_dast-m6-security-boundary-audit-and-gates.md`](../implementation-logs/2026-12-20_dast-m6-security-boundary-audit-and-gates.md) and paired portfolio handover `v6` in `test-automation-portfolio/session-notes/`.
