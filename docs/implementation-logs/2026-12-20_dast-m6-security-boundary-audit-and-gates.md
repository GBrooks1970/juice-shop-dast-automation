# DAST-M6 — Security boundary, dependency audit, fail-closed gates and reconciliation — 2026-12-20

## Session Summary

Reopened `juice-shop-dast-automation` briefly from Resting to Active under owner-approved Tranche 1
maintenance plan `DAST-M6 v1` (approved 2026-12-16 by Gary Brooks; merge authority: owner). All nine
findings (`AG4-01`..`AG4-09`) from `CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z` were resolved,
promoted candidate `DAST-C1` was delivered with unit and subprocess CLI negative controls, activated
trigger `DAST-M2` was discharged by upgrading `actions/upload-artifact` to SHA-pinned v7 (zero
annotations), and the portfolio weekly `.github/workflows/dependency-audit.yml` workflow (`D6`) was
added. All PR CI checks (`ci`, `Dependency audit`) and the owner-authorised one-time branch dispatch
of `DAST repeatability probe` passed on the first attempt on commit `5f95049`. PR #18 remains open
and unmerged awaiting owner merge authority.

The implementation followed the owner-approved plan
([`docs/implementation-plans/2026-12-15_dast-m6-security-boundary-audit-and-gates.md`](../implementation-plans/2026-12-15_dast-m6-security-boundary-audit-and-gates.md));
the approval record and backlog v16 were committed first (`83a3049`) before any dependency or code edit.

---

## Objectives

1. ✅ Record owner approval (`83a3049`) and transition plan to `in-progress` (`8188220`) before code edits.
2. ✅ Remediate all active dev-only `npm audit` advisories in an isolated commit (`2e4c464`), align `engines` to Node 24, add `"license": "MIT"`, and add CI + weekly scheduled audit workflows (`AG4-01`, `D6`, `M6-D1 (a)`).
3. ✅ Remove host port publication from `scripts/run-scan.mjs` (private-network readiness probe via pinned `ZAP_IMAGE`), bind `scripts/run-bdd.mjs` to `127.0.0.1`, validate `JUICE_SHOP_URL` loopback-only in `src/screenplay/target.ts`, consolidate pins in `scripts/pins.mjs`, and guarantee `finally { teardown(); }` plus `SIGINT`/`SIGTERM` cleanup (`AG4-02`, `AG4-03`, `AG4-07`, `AG4-08`).
4. ✅ Harden `src/findings/zap-report.ts` fail-closed (`ZapReportValidationError`), implement `DAST-C1` testable CLI entry points and negative controls, frame `site/zap-report.html` via `wrapZapHtmlReport()`, and retain raw CI reports on failure using `actions/upload-artifact` v7 (`AG4-04`, `AG4-05`, `DAST-M2`).
5. ✅ Strengthen BDD Scenario 3 (HTTP 403 pre-bypass control + verified backup content check), fix verdict XSS overclaim, parameterise `theInjectionYieldedSessionFor(email)`, expand `tsconfig.json`, migrate repeatability probe to TypeScript sharing `zap-report.ts`, eliminate Windows `DEP0190`, and reconcile `docs/dast-lane-design.md`, `README.md`, and `cucumber.mjs` (`AG4-06`..`AG4-09`).
6. ✅ Verify on Windows Node 24 and on hosted Linux CI (`ci`, `Dependency audit`, and authorised one-time branch `DAST repeatability probe`), then open unmerged PR #18 for owner merge decision.

---

## Test Results

| Environment | Suite / Gate | Before | After | Status |
|---|---|---|---|---|
| Windows (`DESKTOP-SDT5U6B`, Node `v24.18.0`, npm `11.16.0`) | `npm audit` | exit 1 (4 advisories: 2 High, 2 Moderate) | exit 0 (`found 0 vulnerabilities`) | ✅ PASS |
| Windows | `npm run verify` (`tsc --noEmit` + Vitest) | `src/`+`tests/` only; 27 tests / 3 files + `[DEP0190]` warning | All 4 dirs (`src/`, `tests/`, `scripts/`, `features/`); **79 tests / 6 files**; **0 `[DEP0190]` warnings** | ✅ PASS |
| Windows | `npm run bdd:dry` | 1 hook, 4 scenarios, 11 steps | 1 hook, 4 scenarios, **14 steps** | ✅ PASS |
| Windows | `npm run scan:verdict` + `npm run pages:build` (against local ZAP 2.17.0 `reports/`) | `zap-report.html` unframed; verdict claimed XSS | PASS (7 gating, 2 informational, accurate scope); both `site/index.html` and `site/zap-report.html` framed | ✅ PASS |
| Windows local Docker | `npm run dast` / `npm run bdd` | n/a | Docker Desktop daemon not running on host `DESKTOP-SDT5U6B` (`E:\_DockerData`, 221.41 GB free); explicitly verified on hosted Linux CI below | ⏸️ BLOCKED (local daemon stopped; covered on hosted Linux CI) |
| Linux CI (`ubuntu-latest`, Node 24) | `Dependency audit` PR run [`50673379144`](https://github.com/GBrooks1970/juice-shop-dast-automation/actions/runs/50673379144) on `5f95049` | n/a | `npm audit --audit-level=moderate` exit 0 (9 s); `dependency-audit-report` uploaded (318 B); 0 annotations | ✅ PASS |
| Linux CI (`ubuntu-latest`, Node 24) | `ci` PR run [`50673379049`](https://github.com/GBrooks1970/juice-shop-dast-automation/actions/runs/50673379049) on `5f95049` | Node 20 `upload-artifact` warning | `Verify` (16 s: typecheck, 79 tests, `bdd:dry`, `npm audit --audit-level=high`) + `Scan + confirm` (1 m 53 s: zero-host-port private-network scan, 7-class PASS, 4/4 BDD scenarios & 14/14 steps, `zap-report` 23,371 B); **0 annotations** | ✅ PASS |
| Linux CI (`ubuntu-latest`, Node 24) | `DAST repeatability probe` authorised dispatch [`50673377795`](https://github.com/GBrooks1970/juice-shop-dast-automation/actions/runs/50673377795) on `5f95049` | n/a | 4 m 12 s: 3/3 fresh-container zero-host-port passive scans produced identical 7-class gating set; `repeatability-reports` uploaded (69,099 B); BDD 4/4 scenarios & 14/14 steps; **0 annotations** | ✅ PASS |

All 8 mandatory failing negative controls from the plan passed (loopback URL guard, malformed ZAP alert guard, `check-findings.ts` in-process and subprocess, `build-pages.ts` in-process and subprocess, `run-scan.mjs` teardown on missing/empty reports and `ENOENT`, raw un-wrapped ZAP HTML framing failure, live Scenario 3 HTTP 403 pre-bypass rejection on `/ftp/coupons_2013.md.bak`, and invalid `JUICE_SHOP_PORT` rejection).

---

## Changes Implemented

### 1. Approval record and backlog v16 (`83a3049`, `8188220`)
**Files changed:**
- `docs/implementation-plans/2026-12-15_dast-m6-security-boundary-audit-and-gates.md` — recorded verbatim owner approval (`2026-12-16`, Gary Brooks), filled `M6-D1`..`M6-D3`, then transitioned to `in-progress`.
- `docs/implementation-plans/_index.md` — indexed approval and `in-progress` state.
- `docs/backlog.md` — v16 reopening `Active` with `DAST-M6` (HIGH), promoted `DAST-C1` (MEDIUM), triggered `DAST-M2`, and reconciled header test count and audit status.

### 2. Isolated dependency remediation and package metadata (`2e4c464`)
**Files changed:**
- `package.json`, `package-lock.json` — bumped `vitest` to `^4.1.12` (resolving `@vitest/mocker@4.1.12`, `vite@8.4.4`, `postcss@8.5.35`, `source-map-js@1.3.0`, and `nanoid@3.3.20` naturally without the legacy `nanoid` override); added `"overrides": { "semver": "^7.8.6" }` to patch newly published moderate `GHSA-rfgr-cjwv-66j6` under `@cucumber/cucumber@13.3.0`; added `"license": "MIT"` and `"engines": { "node": "^24.0.0" }`. Achieved `npm audit` = 0 across all severities.

### 3. Security containment, single-source pins, and fail-safe teardown (`6b3f8b0`)
**Files changed:**
- `scripts/pins.mjs`, `scripts/pins.d.mts` (new) — single source of truth for digest-pinned Juice Shop `20.1.1` and OWASP ZAP `2.17.0`.
- `scripts/docker-utils.mjs`, `scripts/docker-utils.d.mts` — imported pins from `scripts/pins.mjs`, surfaced Docker stderr in `docker()`, added strict `1..65535` integer validation in `getJuiceShopPort()`, added private-network `waitForContainerReady()` via already-pinned `ZAP_IMAGE`, and updated `waitForReady()` to probe `127.0.0.1` with `AbortSignal.timeout(5_000)`.
- `scripts/run-scan.mjs`, `scripts/run-scan.d.mts` — removed `-p 3000:3000` completely, switched to `waitForContainerReady()`, exported testable `runScan(deps?)`, checked `zap.error` and non-empty report sizes, removed `process.exit(1)` inside `try`, and added idempotent `finally { safeTeardown(); }` plus `SIGINT`/`SIGTERM` handlers.
- `scripts/run-bdd.mjs` — bound `-p 127.0.0.1:${PORT}:3000`, passed `JUICE_SHOP_URL=http://127.0.0.1:${PORT}`, scoped container names for non-default ports, and added `SIGINT`/`SIGTERM` teardown handlers.
- `src/findings/expected-classes.ts` — re-exported `PINS` from `scripts/pins.mjs`.
- `src/screenplay/target.ts`, `src/screenplay/call-juice-shop.ts`, `features/support/hooks.ts` — added strict loopback `http:` validation (`resolveTargetBaseUrl()`) and `AbortSignal.timeout(15_000)` on `fetch()`.

### 4. Fail-closed ZAP parser, `DAST-C1` CLI gates, framing, Scenario 3, probe, Windows spawn, and tests (`117a11a`)
**Files changed:**
- `src/findings/zap-report.ts` — added `ZapReportValidationError`, `parseZapReport()`, `parseZapReportJson()`, and strict `normalise()` / `parseRiskBand()`.
- `src/findings/verdict.ts` — corrected honest scope line to name actual BDD confirmations (SQLi login bypass, sensitive-file exposure, poison-null-byte bypass, IDOR) without overclaiming XSS.
- `scripts/check-findings.ts`, `scripts/build-pages.ts` — exported `runCheckFindings()` and `runBuildPages()`, added `wrapZapHtmlReport()` injecting scoped `.dast-framing` banner + return link into `site/zap-report.html`, hardened `esc()` for quotes, and added local report-path CLI flags for subprocess testing.
- `src/screenplay/exploits.ts`, `features/exploits.feature`, `features/steps/exploit.steps.ts` — replaced fixed `TheInjectionYieldedAdminSession` with `theInjectionYieldedSessionFor(email)`; added direct `/ftp/coupons_2013.md.bak` HTTP 403 check and verified non-HTML `coupons_2013.md.bak` content marker (`n<MibgC7sn`) to Scenario 3.
- `tsconfig.json` — expanded `include` to cover `scripts/**/*.ts` and `features/**/*.ts`.
- `scripts/run-repeatability-probe.ts` (replacing `scripts/run-repeatability-probe.mjs`) and `package.json` — shared `src/findings/zap-report.ts` parser directly and wrote `summary.json` on failure paths too.
- `scripts/run-npm.mjs`, `scripts/run-npm.d.mts` — removed `{ shell: true }` by resolving bundled `npm-cli.js` adjacent to `process.execPath` (using `path.win32` for cross-platform parity) with explicit `cmd.exe /d /s /c` fallback, eliminating `[DEP0190]`.
- `tests/verdict.test.ts`, `tests/build-pages.test.ts`, `tests/run-npm.test.ts`, `tests/target.test.ts` (new), `tests/pins.test.ts` (new), `tests/cli-negative-controls.test.ts` (new) — expanded suite from 27 tests / 3 files to 79 tests / 6 files covering all positive contracts and negative controls.

### 5. CI workflows and documentation reconciliation (`5f95049`)
**Files changed:**
- `.github/workflows/ci.yml` — added workflow concurrency, `bdd:dry`, `npm audit --audit-level=high`, failure-retaining raw report upload via `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9` (v7, discharging `DAST-M2`), and explicit `success()` guard on `main` Pages build/deploy.
- `.github/workflows/dast-repeatability.yml` — added concurrency, guarded `always()` job summary, and failure-retaining `repeatability-reports` upload via `actions/upload-artifact` v7.
- `.github/workflows/dependency-audit.yml` (new) — weekly Mondays 06:00 UTC + `workflow_dispatch` + lockfile PRs, `contents: read`, `npm audit --audit-level=moderate`, `if: always()` `audit-report.json` upload via `actions/upload-artifact` v7.
- `docs/dast-lane-design.md`, `README.md`, `cucumber.mjs` — appended dated section 13 "Current delivered state" amendment preserving v0.1 history, removed leftover PR text and linked MIT `LICENSE` in README, corrected `cucumber.mjs` Actor isolation comment.

---

## Technical Decisions

| Decision | Rationale | Alternatives rejected |
|---|---|---|
| Replace legacy `nanoid` override with `"overrides": { "semver": "^7.8.6" }` | `postcss@8.5.35` naturally resolves `nanoid@^3.3.20`; `@cucumber/cucumber@13.3.0` pinned exact `semver@7.8.5` which hit `GHSA-rfgr-cjwv-66j6` (moderate) while `semver@7.8.6` is a drop-in patch fix. | `npm audit fix --force` (would downgrade Cucumber from v13 to v7.3.2). |
| Probe private-network readiness with throwaway `ZAP_IMAGE` (`--entrypoint bash` + `curl`) | Zero extra Docker images to pin, zero distroless binary assumptions, proves real private-network DNS reachability (`http://juice-shop-dast-target:3000`) with zero host ports published. | `docker exec /nodejs/bin/node` inside distroless Juice Shop; pulling a third `curl` utility image. |
| Use `path.win32` in `scripts/run-npm.mjs` when `platform === 'win32'` | Keeps Windows `npm-cli.js` path resolution deterministic when unit tests execute on Linux CI runners (`ubuntu-latest`). | Using host `node:path` (breaks Windows unit test path joining on Linux). |
| Add local filesystem-only `--report` / `--reports-dir` / `--site-dir` flags to CLI scripts | Enables real subprocess `DAST-C1` negative-control tests against temp fixtures without clobbering repo `reports/` or `site/`, while keeping scan target URL strictly non-configurable. | Mutating repo `reports/` during tests or skipping real subprocess coverage. |

---

## Documentation Updates

- `docs/implementation-plans/2026-12-15_dast-m6-security-boundary-audit-and-gates.md` — approval recorded, transitioned to `in-progress`.
- `docs/implementation-plans/_index.md` — updated `DAST-M6` row.
- `docs/backlog.md` — v16 opening `DAST-M6` and promoted `DAST-C1`, activating `DAST-M2`.
- `docs/dast-lane-design.md` — appended section 13 dated delivered-state amendment.
- `README.md` — reconciled checks, workflow summary, zero-host-port isolation, and MIT `LICENSE` link.
- `cucumber.mjs` — fixed inaccurate shared-token comment.
- `docs/walkthroughs/2026-12-20_dast-m6-security-boundary-audit-and-gates.md` — durable batch walkthrough.
- This immutable implementation log.

---

## Lessons Learned

- Running `npm install` + `npm audit` caught a brand-new transitive moderate advisory (`GHSA-rfgr-cjwv-66j6` on `semver@7.8.5` under `@cucumber/cucumber@13.3.0`) that had emerged after initial planning; targeting `semver@^7.8.6` via npm `overrides` restored `npm audit` to 0 without downgrading Cucumber.
- Inspecting upstream OWASP Juice Shop `v20.1.1` (`ftp/coupons_2013.md.bak` and `routes/fileServer.ts`) before authoring Scenario 3 confirmed both the exact HTTP 403 filter branch and the stable Z85 coupon content marker (`n<MibgC7sn`), which then passed on the first hosted Linux CI run.
- Using `path.win32` inside `npmInvocation()` when testing `platform === 'win32'` avoids subtle Linux-vs-Windows unit test divergence on GitHub Actions.

---

## Recommendations / Next Steps

- [ ] Owner (Gary Brooks) reviews and decides whether to merge PR #18 (`maint/dast-m6-security-boundary-audit-and-gates` -> `main`).
- [ ] After owner merge: verify exact-merge `main` `ci` run and live GitHub Pages (`/` and `/zap-report.html` both HTTP 200 with mandatory framing banner and pinned versions `20.1.1` / `2.17.0`).
- [ ] Open post-merge closure PR updating plan `Outcome` and `_index.md` (`implemented`) and `docs/backlog.md` to v17 (`Resting`, 0 open items), followed by separate portfolio PRs for handover v6 and `portfolio-prompts/registry.yml` sync.

---

*Session logged: 2026-12-20. Author: Antigravity (subagent executing owner-approved DAST-M6 v1); owner: Gary Brooks.*
