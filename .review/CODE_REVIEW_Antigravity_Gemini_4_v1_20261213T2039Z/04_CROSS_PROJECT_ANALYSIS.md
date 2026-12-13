# Cross-Project Analysis (Single-Repository Cross-Cutting Review)

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:39Z
**Baseline:** `94d793618b2c8ac7b7af5526347589a5bc2ccb1e` (`main`)

Because `juice-shop-dast-automation` is a single-project repository, this section evaluates cross-cutting consistency across its internal subsystems: findings model, Screenplay BDD layer, Node Docker orchestration scripts, static Pages renderer, CI workflows, and documentation.

## 1. Tool-Agnostic Tests

- **Clean Gherkin abstraction over HTTP tooling:** [features/exploits.feature](../../features/exploits.feature) expresses exploits in domain terms ("SQL-injection payload", "confidential document", "poison-null-byte suffix", "basket 2") without naming `fetch`, `tsx`, or Docker.
- **Pure findings engine decoupled from ZAP CLI execution:** [src/findings/verdict.ts](../../src/findings/verdict.ts) consumes only the minimal `ZapReport` projection, so unit tests run in Vitest without Docker or ZAP installed ([tests/verdict.test.ts](../../tests/verdict.test.ts)).
- **Tool-specific coupling remains at the expected-class layer:** [src/findings/expected-classes.ts](../../src/findings/expected-classes.ts) keys findings on ZAP-specific `pluginId` strings (`10038`, `10098`, `90004`, etc.), which is appropriate for a ZAP showcase but intentionally not scanner-agnostic.
- **Step assertions still leak HTTP details:** Two steps assert raw HTTP status codes (`Then the server returns it with status 200`), coupling the Gherkin slightly to HTTP transport while leaving Scenario 3 without a business-level content check (`AG4-06`).

## 2. Code-Agnostic Tests

- **External black-box boundary against the SUT:** Both the ZAP passive scan and the Cucumber BDD scenarios interact with OWASP Juice Shop solely over HTTP, completely independent of Juice Shop's internal Node/Angular implementation.
- **Vulnerability coupling is inherent to DAST confirmation:** Scenarios depend on specific Juice Shop 20.1.1 routes (`/rest/user/login`, `/ftp/acquisitions.md`, `/ftp/coupons_2013.md.bak%2500.md`, `/rest/basket/2`), explicitly governed by `DAST-M1` and R2 ([docs/backlog.md](../../docs/backlog.md) lines 250-253, 272-274).
- **Script layer splits across `.mjs` and `.ts`:** Container launchers ([scripts/run-scan.mjs](../../scripts/run-scan.mjs), [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs), [scripts/run-repeatability-probe.mjs](../../scripts/run-repeatability-probe.mjs)) run under plain Node ESM, whereas verdict/Pages scripts ([scripts/check-findings.ts](../../scripts/check-findings.ts), [scripts/build-pages.ts](../../scripts/build-pages.ts)) run under `tsx`. That language boundary directly drove the duplicated ZAP parsing in `run-repeatability-probe.mjs` and the manual `.d.mts` file for `run-npm.mjs` (`AG4-07`).

## 3. Single Source of Truth

- **Expected-class contract is centralised for the verdict path:** [src/findings/expected-classes.ts](../../src/findings/expected-classes.ts) is the single TypeScript source for `EXPECTED_CLASSES` and `PINS` used by `verdict.ts`, `check-findings.ts`, and `build-pages.ts`.
- **Image digests are duplicated across runtime and reporting layers:** [scripts/docker-utils.mjs](../../scripts/docker-utils.mjs) (lines 6-9) and [src/findings/expected-classes.ts](../../src/findings/expected-classes.ts) (lines 16-25) store the exact same SHA-256 digests independently with no automated parity check (`AG4-07`).
- **Gating-class normalisation is duplicated in the repeatability probe:** [scripts/run-repeatability-probe.mjs](../../scripts/run-repeatability-probe.mjs) (lines 15-28) duplicates `GATING_RISK_BANDS`, `riskdesc` splitting, and `classKey` formatting from [src/findings/zap-report.ts](../../src/findings/zap-report.ts) (`AG4-07`).
- **Node version requirements disagree across three files:** [package.json](../../package.json) declares `>=20`, locked `@cucumber/cucumber@13.2.1` requires `22 || 24 || >=26`, and [README.md](../../README.md) / [.github/workflows/ci.yml](../../.github/workflows/ci.yml) pin Node 24 (`AG4-08`).

## 4. API Contract Compliance

- **N/A for formal OpenAPI specification:** This repository tests an external third-party training target (OWASP Juice Shop) and does not own or ship an OpenAPI specification.
- **Minimalist ZAP JSON contract is intentional but too permissive:** [src/findings/zap-report.ts](../../src/findings/zap-report.ts) deliberately models only `site`, `alerts`, `pluginid`, `alert`, and `riskdesc` to avoid brittleness against upstream ZAP fields, yet fails open on unrecognised `riskdesc` or incomplete alerts (`AG4-04`).
- **HTTP response handling in Screenplay is defensive on non-JSON bodies:** [src/screenplay/call-juice-shop.ts](../../src/screenplay/call-juice-shop.ts) (lines 24-29) safely catches `JSON.parse` failures so text/markdown FTP documents and JSON API endpoints share one `CapturedResponse` structure without crashing.
- **Response type assertions lack runtime guards:** [src/screenplay/exploits.ts](../../src/screenplay/exploits.ts) (lines 36, 44, 113) uses unchecked TypeScript casts on `res.json` (mitigated by optional chaining `?.`), while [scripts/check-findings.ts](../../scripts/check-findings.ts) (line 21) and [scripts/build-pages.ts](../../scripts/build-pages.ts) (line 118) cast `JSON.parse(...) as ZapReport` without checking for `null` or non-object payloads (`AG4-04`).

## 5. Screenplay Parity

- **Faithful to the minimal portfolio Screenplay core:** [src/screenplay/core.ts](../../src/screenplay/core.ts) matches the sibling `parabank-bank-automation` house idiom (`Actor`, `Ability`, `Task`, `Question`, `attemptsTo`, `asks`, `remember`, `recall`).
- **Clean one-line step definitions with one parameterisation smell:** Almost every step in [features/steps/exploit.steps.ts](../../features/steps/exploit.steps.ts) delegates directly to one Task or Question, except lines 21-24 where a `{string}` parameter `email` is asserted equal to a hard-coded `'admin@juice-sh.op'` instead of being passed into a parameterised Question (`AG4-08`).
- **Typed `MemoryKey` eliminates magic strings:** Following Gemini v1 review item JSA-R03, [src/screenplay/exploits.ts](../../src/screenplay/exploits.ts) (lines 12-16) centralises `MemoryKey.LastResponse` and `MemoryKey.AuthToken`, though `Actor.remember`/`recall` still accept plain `string` keys rather than a generic key type.
- **Per-scenario actor isolation works cleanly:** [features/support/world.ts](../../features/support/world.ts) creates a new `Actor('Mallory')` per scenario, ensuring no cross-scenario note leakage (contrary to the stale comment in [cucumber.mjs](../../cucumber.mjs) line 2).

## 6. Batch File Design

- **N/A for Windows `.bat`/`.ps1` batch scripts:** This repository ships no `.bat`, `.cmd`, or `.ps1` batch scripts; operational orchestration is implemented in cross-platform Node ESM scripts under `scripts/`. Assessing those Node orchestration scripts:
- **Good shared helper extraction, partial adoption:** [scripts/docker-utils.mjs](../../scripts/docker-utils.mjs) centralises image pins, `stopAndRemoveContainer`, `removeNetwork`, `getJuiceShopPort`, and `waitForReady`, yet [scripts/run-scan.mjs](../../scripts/run-scan.mjs) still hard-codes `TARGET_PORT = 3000` instead of calling `getJuiceShopPort()` (`AG4-02`).
- **Inconsistent cleanup control flow between launchers:** [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) (lines 27-52) properly sets a `failed` flag so `finally { teardown(); }` always executes before `process.exit(...)`, whereas [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (line 86) calls `process.exit(1)` inside `try`, bypassing `finally` (`AG4-03`).
- **Cross-platform npm helper resolves Windows `EINVAL` with a minor warning:** [scripts/run-npm.mjs](../../scripts/run-npm.mjs) cleanly uses `process.execPath` + `npm_execpath` under `npm run` (no shell on any OS), while its direct-node Windows fallback uses `{ shell: true }`, triggering Node 24's `DEP0190` deprecation warning (`AG4-08`).

## 7. Documentation Alignment

- **Backlog v15 vs live security state:** [docs/backlog.md](../../docs/backlog.md) claims zero `npm audit` vulnerabilities and `Resting` status, contradicting live `npm audit` (4 vulnerabilities) and even the repo's own 2026-12-08 workflow plan outcome (`AG4-01`).
- **Backlog v15 internal drift:** [docs/backlog.md](../../docs/backlog.md) line 18 says 21 unit tests while line 197 says 27 unit tests (`AG4-09`).
- **Binding design note vs implemented state:** [docs/dast-lane-design.md](../../docs/dast-lane-design.md) still describes Phase 1 as current, SQLi as unverified, reports as committed to git, BDD as sharing the scan container, and `verify` as running a linter (`AG4-09`).
- **README and runner comment drift:** [README.md](../../README.md) (line 47) retains PR-specific phrasing ("For this workflow change..."), and [cucumber.mjs](../../cucumber.mjs) (line 2) inaccurately claims Scenario 1 seeds Scenario 4's token (`AG4-09`).

## 8. Logging Alignment

- **Consistent component prefixes across scripts:** Console messages follow clear prefixes (`dast:`, `bdd:`, `build-pages:`), making GitHub Actions logs easy to scan.
- **Explicit target framing in verdict logs:** [scripts/check-findings.ts](../../scripts/check-findings.ts) (lines 24-27) prints both pinned versions and the intentionally vulnerable target notice before outputting `formatVerdict(verdict)`.
- **Misleading scope wording in `formatVerdict()`:** [src/findings/verdict.ts](../../src/findings/verdict.ts) (line 76) prints `injection classes (SQLi/XSS) are proven by the BDD confirmation scenarios`, even though no XSS scenario exists (`AG4-06`).
- **Suppressed Docker stderr hides startup root causes:** Both [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (lines 44, 51) and [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) (line 31) run `docker run` / `docker network create` with `{ stdio: 'ignore' }`; if container boot fails (for example due to port 3000 conflict or daemon failure), Docker's error message is suppressed until `execFileSync` throws a generic non-zero status message.

## 9. Test Coverage Metrics

- **Unit tests (Docker-free, executed):** 27/27 passing across 3 Vitest suites in 3.40s -- 14 in [tests/verdict.test.ts](../../tests/verdict.test.ts), 7 in [tests/build-pages.test.ts](../../tests/build-pages.test.ts), and 6 in [tests/run-npm.test.ts](../../tests/run-npm.test.ts).
- **BDD specifications (dry-run verified, live execution skipped):** 1 feature file ([features/exploits.feature](../../features/exploits.feature)), 4 scenarios, 11 steps, and 1 `BeforeAll` hook -- 100% bound in `npm run bdd:dry` (0.27s); live execution requires Docker and was not run here.
- **TypeScript coverage gap:** `npx tsc --noEmit --listFilesOnly` compiles 12 project files (7 under `src/`, 3 under `tests/`, `scripts/build-pages.ts`, `scripts/run-npm.d.mts`), omitting 4 executable `.ts` files (`scripts/check-findings.ts` and `features/**/*.ts`, 25% of the repo's 16 `.ts`/`.d.mts` files) (`AG4-07`).
- **Untested CLI and helper modules:** No unit tests cover `scripts/check-findings.ts`, `scripts/build-pages.ts` (`main()`), `scripts/run-scan.mjs`, `scripts/run-bdd.mjs`, `scripts/docker-utils.mjs`, `scripts/run-repeatability-probe.mjs`, or `src/screenplay/*` (partially captured by candidate `DAST-C1`). No code-coverage reporter (`@vitest/coverage-v8`) is configured.

---

[<- Previous: Project Review](03_PROJECT_REVIEWS/PROJECT_001_JUICE_SHOP_DAST_AUTOMATION.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z.md) | [Next: Recommendations ->](05_RECOMMENDATIONS.md)
