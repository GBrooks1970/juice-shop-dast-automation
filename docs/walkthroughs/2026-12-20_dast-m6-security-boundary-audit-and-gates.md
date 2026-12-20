---
version: 1
created: 2026-12-20T20:09Z
project: juice-shop-dast-automation
type: walkthrough
language: en-GB
---

# Walkthrough: DAST-M6 Security boundary, dependency audit, fail-closed gates and reconciliation

## Scope and authority

  - **Item:** `DAST-M6` (including promoted candidate `DAST-C1`, triggered `DAST-M2`, and portfolio weekly audit `D6`).
  - **Approved plan:** [`docs/implementation-plans/2026-12-15_dast-m6-security-boundary-audit-and-gates.md`](../implementation-plans/2026-12-15_dast-m6-security-boundary-audit-and-gates.md) (`version: 1`, approved by Gary Brooks on `2026-12-16`; `M6-D1 (a)`, `M6-D2 (a)`, `M6-D3 (a)`, `A6`).
  - **Branch and PR:** `maint/dast-m6-security-boundary-audit-and-gates` -> `main` (`479691f`), [PR #18](https://github.com/GBrooks1970/juice-shop-dast-automation/pull/18) (**unmerged**; merge authority remains with Gary Brooks).
  - **Target framing:** OWASP Juice Shop (`20.1.1`) is an intentionally vulnerable OWASP training target scanned passively by OWASP ZAP (`2.17.0`); all findings and BDD exploit confirmations are expected and never report on any real system.

## Commit sequence

| Order | SHA | Scope |
|---|---|---|
| 1 | `83a3049` | Approval record in `DAST-M6` v1 plan, `_index.md`, and `docs/backlog.md` v16 (committed before any code or dependency edits) |
| 2 | `8188220` | Plan and `_index.md` transition to `in-progress` |
| 3 | `2e4c464` | Isolated dependency remediation (`package.json`, `package-lock.json`: `vitest ^4.1.12`, `semver ^7.8.6` override, dropped obsolete `nanoid` override, Node 24 `engines`, `"license": "MIT"`) |
| 4 | `6b3f8b0` | Zero-host-port DAST scan with private-network `ZAP_IMAGE` readiness probe, loopback-only BDD container (`127.0.0.1`), `resolveTargetBaseUrl()` loopback guard, `scripts/pins.mjs` single source, fail-safe `finally` + signal teardown, `AbortSignal.timeout(15_000)` |
| 5 | `117a11a` | Fail-closed `parseZapReport`/`parseZapReportJson`/`ZapReportValidationError`, `DAST-C1` CLI entry points & tests, `wrapZapHtmlReport()` framing for `site/zap-report.html`, honest verdict scope, strengthened BDD Scenario 3, expanded `tsconfig.json`, TypeScript repeatability probe, zero-`DEP0190` Windows npm spawn |
| 6 | `5f95049` | `.github/workflows/ci.yml` (`--audit-level=high`, concurrency, v7 failure-retaining upload discharging `DAST-M2`), `.github/workflows/dast-repeatability.yml` (concurrency, summary guard, v7 upload), new `.github/workflows/dependency-audit.yml` (weekly `--audit-level=moderate` + `if: always()` upload), `docs/dast-lane-design.md` section 13 amendment, `README.md`, `cucumber.mjs` |
| 7 | Follow-up | Immutable implementation log and this durable walkthrough citing verified CI and repeatability evidence |

## Empirical verification evidence

### Local Windows verification (`DESKTOP-SDT5U6B`, Node `v24.18.0`, npm `11.16.0`)

  - **`npm audit`:** exited `0` (`found 0 vulnerabilities` across all severities). Resolved `vitest@4.1.12`, `@vitest/mocker@4.1.12`, `vite@8.4.4`, `postcss@8.5.35`, `source-map-js@1.3.0`, `nanoid@3.3.20`, `@cucumber/cucumber@13.3.0`, `semver@7.8.6`.
  - **`npx tsc --noEmit --listFilesOnly`:** verified strict typecheck coverage across all 23 project TypeScript / `.d.mts` files in `src/`, `tests/`, `scripts/`, and `features/`.
  - **`npm run verify`:** exited `0` — `tsc --noEmit` clean; Vitest passed **79/79 tests across 6 files** (`pins.test.ts` 2, `target.test.ts` 21, `build-pages.test.ts` 11, `verdict.test.ts` 16, `run-npm.test.ts` 7, `cli-negative-controls.test.ts` 22) in `10.78 s` with **zero `[DEP0190]` warnings**.
  - **`npm run bdd:dry`:** exited `0` — `1 hook (1 skipped)`, `4 scenarios (4 skipped)`, `14 steps (14 skipped)`.
  - **`npm run scan:verdict` & `npm run pages:build` (local ZAP 2.17.0 `reports/`):** verdict PASS (7 gating classes, 2 informational, zero XSS claim); generated `site/index.html` and `site/zap-report.html` both confirmed to carry the `.dast-framing` banner, pinned versions `20.1.1` / `2.17.0`, and return link to `./`.
  - **Local Docker status (recorded explicitly):** Host `DESKTOP-SDT5U6B` has Docker storage configured under `E:\_DockerData` (`221.41 GB` free on `E:`), and `docker info` confirmed Docker Desktop daemon was not running locally during this session. Local `npm run dast` and `npm run bdd` were therefore skipped rather than assumed; all live Docker container execution, private-network readiness, passive scanning, and BDD confirmations were verified on hosted Linux CI below.

### Hosted Linux CI verification (commit `5f95049aeff0479d15398d1ddca75a8c051e3135`)

  - **`Dependency audit` PR run [`50673379144`](https://github.com/GBrooks1970/juice-shop-dast-automation/actions/runs/50673379144):** `success` in `9 s`; `npm audit --audit-level=moderate` exited `0`; uploaded `dependency-audit-report` (`318` bytes); `0` annotations.
  - **`ci` PR run [`50673379049`](https://github.com/GBrooks1970/juice-shop-dast-automation/actions/runs/50673379049):** `success` on first attempt with `0` annotations:
    - `Verify (typecheck + unit + audit)`: `success` (`16 s`) — `npm ci` (`found 0 vulnerabilities`), `npm run verify` (79/79), `npm run bdd:dry` (4 scenarios / 14 steps), `npm audit --audit-level=high` (`found 0 vulnerabilities`).
    - `Scan + confirm (Juice Shop + ZAP)`: `success` (`1 m 53 s`) — booted `bkimminich/juice-shop` with zero host ports, verified private-network readiness via pinned `ZAP_IMAGE`, ran ZAP passive baseline (`exit=2`), passed 7-class positive-detection verdict, passed BDD on `127.0.0.1:3000` (`4 scenarios (4 passed)`, `14 steps (14 passed)`), uploaded `zap-report` (`23,371` bytes) via SHA-pinned `actions/upload-artifact` v7 with zero Node 20 deprecation warning.
    - `Deploy GitHub Pages`: `skipped` (PR event).
  - **`DAST repeatability probe` authorised dispatch [`50673377795`](https://github.com/GBrooks1970/juice-shop-dast-automation/actions/runs/50673377795):** `success` in `4 m 12 s` with `0` annotations — 3/3 independent fresh-container zero-host-port scans produced the identical 7-class gating set, uploaded `repeatability-reports` (`69,099` bytes), recorded job summary, and passed BDD (`4 scenarios (4 passed)`, `14 steps (14 passed)`).

## Mandatory failing negative controls verified

| # | Control | Evidence | Status |
|---|---|---|---|
| 1 | Loopback URL guard (`AG4-02`) | `tests/target.test.ts` rejects `https://example.com`, `https://localhost:3000`, `http://example.com:3000`, `http://0.0.0.0:3000`, `http://192.168.1.10:3000`, `http://127.0.0.2:3000`, `http://user:pass@localhost:3000`, non-root path, query, hash, and `not-a-url` synchronously in both `resolveTargetBaseUrl()` and `CallJuiceShop.at()`. | ✅ PASS |
| 2 | Malformed ZAP alert guard (`AG4-04`) | `tests/verdict.test.ts` proves `parseZapReport()`, `parseZapReportJson()`, and `normalise()` throw `ZapReportValidationError` on `Bogus (High)`, missing `pluginid`/`alert`/`riskdesc`, `null`, primitives, arrays, `{}`, `{ site: 'bad' }`, empty JSON, and invalid JSON. | ✅ PASS |
| 3 | `scripts/check-findings.ts` (`DAST-C1`) | `tests/cli-negative-controls.test.ts` proves exit `1` + stderr diagnostic both in-process and via real `node --import tsx/esm` subprocess for missing, 0-byte, corrupt, schema-invalid, and failing-verdict reports. | ✅ PASS |
| 4 | `scripts/build-pages.ts` (`DAST-C1`) | `tests/cli-negative-controls.test.ts` proves exit `1` and zero files written to `siteDir` both in-process and via real subprocess for missing `report.json`, missing `report.html`, empty/invalid JSON, empty HTML, and failing verdict. | ✅ PASS |
| 5 | `scripts/run-scan.mjs` teardown (`AG4-03`, `DAST-C1`) | `tests/cli-negative-controls.test.ts` proves exit `1`, zero `-p`/`--publish` args, and `teardown()` called once in `finally` on missing reports, 0-byte report, and `zap.error` (`ENOENT`). | ✅ PASS |
| 6 | Direct `zap-report.html` framing (`AG4-05`) | `tests/build-pages.test.ts` proves raw un-wrapped ZAP HTML fails `hasMandatoryTrainingFraming()` while `wrapZapHtmlReport(rawHtml, PINS)` passes and preserves original ZAP markup. | ✅ PASS |
| 7 | BDD Scenario 3 pre-bypass 403 control (`AG4-06`) | Live hosted Linux CI (`50673379049` & `50673377795`) proved direct `/ftp/coupons_2013.md.bak` returns HTTP `403` before `/ftp/coupons_2013.md.bak%2500.md` returns HTTP `200` with verified non-HTML backup marker `n<MibgC7sn`. | ✅ PASS |
| 8 | Invalid `JUICE_SHOP_PORT` (`AG4-08`) | `tests/target.test.ts` proves `getJuiceShopPort()` throws on `0`, `-1`, `65536`, `abc`, `3000abc`, `3000.5`, and whitespace. | ✅ PASS |

## Next actions

  - **Owner decision:** Review and merge [PR #18](https://github.com/GBrooks1970/juice-shop-dast-automation/pull/18) (`merge-authority: owner`).
  - **Post-merge:** Verify exact-merge `main` `ci` run and live GitHub Pages (`/` and `/zap-report.html` both HTTP 200 with framing banner), then run closure PR (plan `Outcome`, `_index.md` `implemented`, `docs/backlog.md` v17 `Resting`), handover v6 PR (`test-automation-portfolio`), and `registry.yml` sync PR (`portfolio-prompts`).
