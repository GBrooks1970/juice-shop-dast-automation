# Risks and Issues

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_JUICE_SHOP_DAST_AUTOMATION.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:39Z
**Baseline:** `94d793618b2c8ac7b7af5526347589a5bc2ccb1e` (`main`)

## Risk Register

Risks are numbered from high to low severity within the scope of a local/CI DAST automation showcase targeting an intentionally vulnerable training application. Explicit contradictions against [docs/backlog.md](../../docs/backlog.md) (v15) are called out where present.

| ID | Severity | Summary | Backlog Status | Primary Evidence |
| --- | --- | --- | --- | --- |
| AG4-01 | HIGH | 4 active `npm audit` vulnerabilities (2 high, 2 moderate) and no CI audit gate | Contradicts backlog v15 ("0 vulnerabilities", "Resting") | [package-lock.json](../../package-lock.json), [docs/backlog.md](../../docs/backlog.md) (lines 17-19), [.github/workflows/ci.yml](../../.github/workflows/ci.yml) |
| AG4-02 | HIGH | Non-loopback Docker port publishing and unvalidated `JUICE_SHOP_URL` active-exploit target | Unrecorded gap against design note section 7 | [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (line 49), [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) (line 30), [src/screenplay/target.ts](../../src/screenplay/target.ts) (line 10) |
| AG4-03 | MEDIUM | `process.exit(1)` inside `try` bypasses container/network `finally` teardown | Unrecorded | [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (lines 81-91) |
| AG4-04 | MEDIUM | Unknown/malformed ZAP alerts evade the new-class guard; CLI failure paths untested | Partially tracked as unauthorised candidate `DAST-C1` | [src/findings/zap-report.ts](../../src/findings/zap-report.ts) (lines 50-64), [scripts/check-findings.ts](../../scripts/check-findings.ts) (line 21), [scripts/build-pages.ts](../../scripts/build-pages.ts) (line 118) |
| AG4-05 | MEDIUM | Direct `zap-report.html` lacks mandatory framing banner; CI drops raw reports on failure | Unrecorded (touches dormant trigger `DAST-M2`) | [scripts/build-pages.ts](../../scripts/build-pages.ts) (line 128), [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (lines 55-60), [.github/workflows/dast-repeatability.yml](../../.github/workflows/dast-repeatability.yml) (lines 23-31) |
| AG4-06 | MEDIUM | Poison-null-byte scenario proves only HTTP 200; verdict log overstates XSS coverage | Unrecorded | [features/exploits.feature](../../features/exploits.feature) (lines 23-25), [features/steps/exploit.steps.ts](../../features/steps/exploit.steps.ts) (lines 37-39), [src/findings/verdict.ts](../../src/findings/verdict.ts) (line 76) |
| AG4-07 | LOW | `tsconfig.json` omits BDD glue and verdict CLI; duplicated image digests and ZAP parser | Unrecorded | [tsconfig.json](../../tsconfig.json) (line 19), [scripts/docker-utils.mjs](../../scripts/docker-utils.mjs) (lines 6-9), [scripts/run-repeatability-probe.mjs](../../scripts/run-repeatability-probe.mjs) (lines 15-28) |
| AG4-08 | LOW | Node `engines` conflict, missing `package.json` licence, Windows `DEP0190`, fixed container names, unbounded `fetch` | Unrecorded | [package.json](../../package.json) (line 8), [scripts/run-npm.mjs](../../scripts/run-npm.mjs) (line 25), [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) (line 18), [src/screenplay/call-juice-shop.ts](../../src/screenplay/call-juice-shop.ts) (line 22) |
| AG4-09 | LOW | Documentation drift across backlog header, binding design note, README, and `cucumber.mjs` | Contradicts backlog v15 / current `main` | [docs/backlog.md](../../docs/backlog.md) (line 18), [docs/dast-lane-design.md](../../docs/dast-lane-design.md) (lines 166-246), [README.md](../../README.md) (line 47), [cucumber.mjs](../../cucumber.mjs) (line 2) |

---

## AG4-01 - HIGH - Active dependency advisories contradict backlog v15 and lack a CI audit gate

- **Risk Description/Explanation:** Running `npm audit` on `main` (`94d7936`) fails with exit code 1 and reports **4 vulnerabilities (2 High, 2 Moderate)** across `source-map-js`, `vite`, `@vitest/mocker`, and `vitest`, all fixable via `npm audit fix`. This directly contradicts [docs/backlog.md](../../docs/backlog.md), which claims "achieving zero vulnerabilities on `npm audit`", "0 outstanding items", and `Resting` status. Notably, [docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md](../../docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md) already recorded these exact 4 advisories during installation on 8 December 2026, yet neither a backlog item nor a qualification was added when `docs/backlog.md` was updated to v15 on 13 December 2026. Furthermore, [.github/workflows/ci.yml](../../.github/workflows/ci.yml) never runs `npm audit`, allowing advisories to accumulate silently after DAST-M4 closed.
- **Evidence Outline:**
  - `npm audit` executed 2026-12-13 (exit 1):
    - `source-map-js@1.2.1` (High, `GHSA-68fv-2mgg-jv7q`, CVSS 7.5, CWE-1284: event-loop denial of service).
    - `vite@8.3.0` (High, `GHSA-587h-7wmj-h5pm` CWE-77, plus Moderate `GHSA-698v-4r3x-3vcv`, `GHSA-r825-w8mm-5pxw`, `GHSA-rq7h-c2jc-7f22`, `GHSA-vfpm-58rq-9qcg`, and Low `GHSA-9jrq-w75r-8gcw`).
    - `@vitest/mocker@4.1.11` / `vitest@4.1.11` (Moderate, `GHSA-qxg6-89mg-rqv8` CVSS 4.7, `GHSA-xp26-3454-mjgp` CVSS 5.9 Windows backslash traversal).
  - [docs/backlog.md](../../docs/backlog.md) (lines 17-19, 116-124): claims zero vulnerabilities on `npm audit` and zero open items.
  - [docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md](../../docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md) (lines 84-85): "The install reported two moderate and two high advisories. Dependencies stayed unchanged."
  - [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (lines 18-30): `verify` job runs `npm ci` and `npm run verify`, with no `npm audit` step or scheduled audit workflow.
- **Impact Analysis:** Exposure is bounded because all four affected packages are dev-only (`vitest` / `vite` / `postcss` dependency chain) and run only on repository-controlled test inputs. However, leaving two High and two Moderate advisories unrecorded in a security-testing showcase repository -- while its canonical backlog asserts zero vulnerabilities -- damages portfolio credibility and repeats the exact gap DAST-M4 was opened to close.
- **Refactor Recommendation and Strategy:** Open a tracked maintenance item (e.g. `DAST-M6`) with an approved implementation plan to update `vitest` (`4.1.12`) and regenerate `package-lock.json` via `npm audit fix` (confirming whether the `nanoid` override in [package.json](../../package.json) line 30 is still needed), verify `npm audit` returns 0 vulnerabilities alongside green `npm run verify` and `npm run bdd:dry`, and add either a CI `npm audit --audit-level=moderate` check or a weekly scheduled audit workflow matching sibling portfolio repos.

---

## AG4-02 - HIGH - Non-loopback container publication and unvalidated active-exploit target URL weaken section 7 containment

- **Risk Description/Explanation:** Two code paths weaken the non-negotiable local-only safety boundary in [docs/dast-lane-design.md](../../docs/dast-lane-design.md) (section 7):
  1. Both [scripts/run-scan.mjs](../../scripts/run-scan.mjs) and [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) publish Juice Shop's port without a host bind address (`-p 3000:3000` and `-p ${PORT}:3000`), which defaults to `0.0.0.0` in Docker rather than `127.0.0.1`. Moreover, [scripts/run-scan.mjs](../../scripts/run-scan.mjs) does not even need a host-published port for ZAP (which talks over the private `juice-shop-dast` network), and it ignores `JUICE_SHOP_PORT` from [scripts/docker-utils.mjs](../../scripts/docker-utils.mjs).
  2. [src/screenplay/target.ts](../../src/screenplay/target.ts) reads `process.env.JUICE_SHOP_URL` verbatim with no loopback validation. Because the BDD suite performs active SQL injection, poison-null-byte traversal, and IDOR requests, any invocation with `JUICE_SHOP_URL=https://external.example` aims active exploits at an external host, contradicting the design commitment that "no mechanism capable of aiming outward will be built".
- **Evidence Outline:**
  - [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (lines 47-51):
    ```javascript
    // scripts/run-scan.mjs (lines 47-51)
    docker([
      'run', '-d', '--name', CONTAINER, '--network', NETWORK,
      '-p', `${TARGET_PORT}:${TARGET_PORT}`,
      JUICE_SHOP_IMAGE,
    ], { stdio: 'ignore' });
    ```
  - [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) (line 30): `'-p', `${PORT}:3000`` without `127.0.0.1:`.
  - [src/screenplay/target.ts](../../src/screenplay/target.ts) (line 10):
    ```typescript
    // src/screenplay/target.ts (line 10)
    export const TARGET_BASE_URL = process.env.JUICE_SHOP_URL ?? 'http://localhost:3000';
    ```
  - [docs/dast-lane-design.md](../../docs/dast-lane-design.md) (lines 180-185): states that no mechanism capable of aiming outward will be built and exploit scenarios run only against the locally-booted pinned container.
- **Impact Analysis:** On a developer laptop connected to a shared or untrusted network (subject to local firewall and Docker Desktop networking; actual external reachability was not tested), running `npm run dast` or `npm run bdd` can expose an intentionally vulnerable application on non-loopback interfaces. Separately, an unguarded `JUICE_SHOP_URL` allows active exploit payloads to leave the local host if misconfigured in CI or a local shell.
- **Refactor Recommendation and Strategy:**
  - Bind host-published ports explicitly to loopback (`127.0.0.1:${PORT}:3000`) in [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs), and either eliminate host publication in [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (probing readiness inside the private Docker network) or bind `127.0.0.1:${PORT}:3000` using `getJuiceShopPort()`.
  - Parse and validate `JUICE_SHOP_URL` in [src/screenplay/target.ts](../../src/screenplay/target.ts) using `new URL(...)`, permitting only `http:` scheme and loopback hostnames (`localhost`, `127.0.0.1`, `[::1]`), throwing synchronously on any other host, and cover the guard with unit tests.

---

## AG4-03 - MEDIUM - Missing-report failure path in `scripts/run-scan.mjs` bypasses `finally` teardown

- **Risk Description/Explanation:** When ZAP exits without writing `reports/report.json` or `reports/report.html`, [scripts/run-scan.mjs](../../scripts/run-scan.mjs) logs an error and immediately calls `process.exit(1)` inside the `try` block. In Node.js, `process.exit()` terminates the process without unwinding into the surrounding `finally` block, so `teardown()` never executes. In addition, `zap.error` from `spawnSync` is never inspected before reporting `exit=null`.
- **Evidence Outline:**
  - [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (lines 77-91):
    ```javascript
    // scripts/run-scan.mjs (lines 77-91)
    console.log(`dast: zap-baseline.py exit=${zap.status} (non-zero is expected on this target)`);

    const reportJson = resolve(REPORTS, 'report.json');
    const reportHtml = resolve(REPORTS, 'report.html');
    if (!existsSync(reportJson) || !existsSync(reportHtml)) {
      console.error(
        'dast: ZAP did not write reports/report.{json,html} ...',
      );
      process.exit(1);
    }
    console.log('dast: wrote reports/report.json + reports/report.html');
    } finally {
      teardown();
    }
    ```
- **Impact Analysis:** If Docker fails to start ZAP, runs out of space, or hits a bind-mount permission error on a developer workstation, the intentionally vulnerable `juice-shop-dast-target` container remains running (currently bound on `0.0.0.0:3000`, compounding `AG4-02`) and the `juice-shop-dast` network leaks until the next run clears it.
- **Refactor Recommendation and Strategy:** Mirror [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) (lines 27-52): record `let failed = false`, check `zap.error`, set `failed = true` (or throw an error caught before `finally`), allow `finally { teardown(); }` to run unconditionally, and call `process.exit(failed ? 1 : 0)` only after `finally`. Add a unit test with mocked runner/filesystem dependencies proving teardown executes when reports are absent (aligning with `DAST-C1`).

---

## AG4-04 - MEDIUM - Malformed or unrecognised ZAP alerts evade the new-class guard, and CLI negative controls are untested

- **Risk Description/Explanation:** Two weaknesses reduce confidence in the fail-closed verdict contract:
  1. [src/findings/zap-report.ts](../../src/findings/zap-report.ts) maps any unrecognised or missing `riskdesc` prefix to `'Informational'` in `parseRiskBand()` (lines 50-53) and silently skips alerts missing `pluginid` or `alert` in `normalise()` (line 64). Because `gatingOnly()` excludes `Informational`, an alert with a mutated risk label (such as a schema change or corrupted value) or missing metadata is silently ignored rather than failing the gate. Existing tests in [tests/verdict.test.ts](../../tests/verdict.test.ts) (lines 32-45) currently codify this permissive behaviour.
  2. The CLI entry points surrounding `evaluate()` have zero unit tests for invalid inputs: [scripts/check-findings.ts](../../scripts/check-findings.ts) (line 21) and [scripts/build-pages.ts](../../scripts/build-pages.ts) (line 118) call `JSON.parse(...) as ZapReport` without catching malformed JSON or validating that the root value is a non-null object containing an array `site` property. If `report.json` contains `null`, `normalise(null)` throws an unhandled `TypeError`. This CLI negative-control gap is now partially recorded as unauthorised candidate `DAST-C1` in [docs/backlog.md](../../docs/backlog.md) (lines 222-243).
- **Evidence Outline:**
  - [src/findings/zap-report.ts](../../src/findings/zap-report.ts) (lines 50-53, 62-64):
    ```typescript
    // src/findings/zap-report.ts (lines 50-53)
    function parseRiskBand(riskdesc: string | undefined): RiskBand {
      const band = (riskdesc ?? '').split(' ')[0];
      return (RISK_BANDS as readonly string[]).includes(band) ? (band as RiskBand) : 'Informational';
    }
    ```
  - [scripts/check-findings.ts](../../scripts/check-findings.ts) (line 21): `const report = JSON.parse(readFileSync(REPORT, 'utf8')) as ZapReport;`
  - [scripts/build-pages.ts](../../scripts/build-pages.ts) (lines 110-124): `main()` checks file existence and verdict pass, but is untested by [tests/build-pages.test.ts](../../tests/build-pages.test.ts).
  - [docs/backlog.md](../../docs/backlog.md) (lines 222-243): candidate `DAST-C1` notes the untested CLI negative controls.
- **Impact Analysis:** A ZAP output schema drift, corrupted JSON, or unexpected risk band could silently slip past the new-class guard while the gate prints "nothing unexpected appeared". Conversely, a truncated JSON file triggers an unstructured stack trace rather than a controlled fail-closed diagnostic.
- **Refactor Recommendation and Strategy:** Introduce an explicit runtime parser/validator for `ZapReport` that preserves genuine `Informational` findings as non-gating while throwing a structured validation error on non-object JSON, non-array `site`, missing `pluginid`/`alert`, or unrecognised `riskdesc` labels. Pair that with promoting `DAST-C1` to add CLI-level negative-control tests covering missing, empty, malformed, and failing reports across `check-findings.ts`, `build-pages.ts`, and `run-scan.mjs`.

---

## AG4-05 - MEDIUM - Direct `zap-report.html` lacks the mandatory framing banner, and CI discards diagnostic reports on failure

- **Risk Description/Explanation:** Two publication and diagnostics gaps weaken R1 (framing on every surface) and incident triage:
  1. [scripts/build-pages.ts](../../scripts/build-pages.ts) renders the mandatory framing banner on `site/index.html`, but copies `reports/report.html` verbatim to `site/zap-report.html` (line 128). Any reader arriving directly at `/zap-report.html` (via search, bookmark, or shared URL) sees raw ZAP vulnerability findings for Juice Shop with no "intentionally vulnerable training target, not a real product" banner -- falling short of [docs/dast-lane-design.md](../../docs/dast-lane-design.md) section 1 (lines 24-26) and section 8 (lines 191-192: "ZAP's HTML report is published to GitHub Pages, wrapped/prefixed with the framing banner").
  2. In [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (lines 46-60), `actions/upload-artifact` runs *after* `Positive-detection verdict` and `BDD exploit confirmations` with the default `if: success()` condition. Whenever `scan:verdict` fails (missing or unexpected class) or BDD fails, the raw `reports/report.{json,html}` generated by ZAP is discarded with the ephemeral runner. Likewise, [.github/workflows/dast-repeatability.yml](../../.github/workflows/dast-repeatability.yml) (lines 23-31) never uploads `repeatability-reports/` as an artefact and skips its summary if any iteration fails.
- **Evidence Outline:**
  - [scripts/build-pages.ts](../../scripts/build-pages.ts) (line 128): `copyFileSync(htmlPath, resolve(SITE, 'zap-report.html'));`
  - [docs/dast-lane-design.md](../../docs/dast-lane-design.md) (lines 24-26, 191-192): requires framing on the report page header and published ZAP HTML report.
  - [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (lines 49-60): upload step has no `if: always()` / `if: ${{ !cancelled() }}` guard, and uses `actions/upload-artifact@ea165f8` (`v4.6.2`, Node 20 runtime annotation tracked under dormant trigger `DAST-M2` in [docs/backlog.md](../../docs/backlog.md) lines 254-262).
  - [.github/workflows/dast-repeatability.yml](../../.github/workflows/dast-repeatability.yml) (lines 23-31): no artefact upload step; summary step runs only on success.
- **Impact Analysis:** Deep links to `zap-report.html` risk misinterpretation of training-target findings (R1). When a scan or verdict fails in CI (as happened during PR #6 / DAST-M3), engineers lose the exact JSON/HTML evidence required to diagnose missing JS chunks or unexpected alerts.
- **Refactor Recommendation and Strategy:**
  - Inject the `framingBanner(PINS)` (plus minimal scoped styles) immediately after `<body>` when writing `site/zap-report.html`, and assert its presence in [tests/build-pages.test.ts](../../tests/build-pages.test.ts). Also consider adding `esc()` handling for `"` and `'` for defence in depth.
  - Add `if: ${{ !cancelled() && hashFiles('reports/**') != '' }}` (or `if: always()` with `if-no-files-found: warn` on failure paths while keeping `scan` fail-closed) to the raw report upload in `ci.yml`, while keeping Pages build/deploy strictly success-only on `main`. At the same time, evaluate dormant trigger `DAST-M2` (upgrading `actions/upload-artifact` from v4.6.2) because modifying that workflow step fires `DAST-M2`'s explicit trigger condition. Upload `repeatability-reports/` in `dast-repeatability.yml` with `if: always()`.

---

## AG4-06 - MEDIUM - Poison-null-byte BDD scenario checks only HTTP 200, and verdict logs inaccurately claim XSS proof

- **Risk Description/Explanation:** Scenario 3 ("The backup-file extension filter is defeated by a poison null byte") asserts only `Then the server returns it with status 200`. Unlike Scenario 2 (which verifies the response body contains `'confidential'`), Scenario 3 never verifies that the response body contains actual backup file content (`coupons_2013.md.bak`) rather than an Angular SPA `index.html` fallback or generic 200 error page, nor does it assert a negative control (that requesting `/ftp/coupons_2013.md.bak` without the null byte is rejected with 403). Separately, [src/findings/verdict.ts](../../src/findings/verdict.ts) (line 76) prints in every CI log that `injection classes (SQLi/XSS) are proven by the BDD confirmation scenarios`, even though the repository has **no XSS scenario** ([docs/backlog.md](../../docs/backlog.md) line 68 explicitly records that IDOR was chosen over XSS).
- **Evidence Outline:**
  - [features/exploits.feature](../../features/exploits.feature) (lines 23-25):
    ```gherkin
    # features/exploits.feature (lines 23-25)
    Scenario: The backup-file extension filter is defeated by a poison null byte (A05)
      When Mallory requests a backup file using a poison-null-byte suffix
      Then the server returns it with status 200
    ```
  - [features/steps/exploit.steps.ts](../../features/steps/exploit.steps.ts) (lines 37-44): `retrieveBackupViaNullByte()` has no paired body-content assertion.
  - [src/findings/verdict.ts](../../src/findings/verdict.ts) (lines 75-77): `'injection classes (SQLi/XSS) are proven by the BDD confirmation scenarios, not by this scan.'`
  - [docs/backlog.md](../../docs/backlog.md) (line 68): `"Chosen over XSS (which reflected empty on this build)."`
- **Impact Analysis:** A status-only check on an Angular SPA risks a false-positive exploit confirmation if routing or static-file handling changes on a future Juice Shop pin bump. Overstating XSS coverage in the CI verdict banner contradicts the project's core principle of truthful scope reporting.
- **Refactor Recommendation and Strategy:** Verify a stable content marker from `coupons_2013.md.bak` during an authorised pinned-target run (plus optionally confirm `/ftp/coupons_2013.md.bak` without `%2500.md` returns 403) and add a content assertion step to Scenario 3. Update [src/findings/verdict.ts](../../src/findings/verdict.ts) (lines 75-77) to describe the actual active-confirmation set (SQL injection, sensitive-file exposure, poison-null-byte bypass, and IDOR) without claiming XSS.

---

## AG4-07 - LOW - Incomplete TypeScript compilation scope and duplicated pin/report logic

- **Risk Description/Explanation:** Three maintainability drifts weaken single-source-of-truth enforcement:
  1. [tsconfig.json](../../tsconfig.json) (line 19) sets `"include": ["src/**/*.ts", "tests/**/*.ts"]`. Running `npx tsc --noEmit --listFilesOnly` proves that `scripts/check-findings.ts`, `features/steps/exploit.steps.ts`, `features/support/hooks.ts`, and `features/support/world.ts` are **excluded** from `npm run typecheck`. (Running strict `tsc` explicitly against those 4 files today exits 0, so closing the gap has zero immediate breakage.)
  2. The Juice Shop and ZAP SHA-256 digests are hard-coded independently in [scripts/docker-utils.mjs](../../scripts/docker-utils.mjs) (lines 6-9) and [src/findings/expected-classes.ts](../../src/findings/expected-classes.ts) (lines 16-25) with no unit test verifying equality.
  3. [scripts/run-repeatability-probe.mjs](../../scripts/run-repeatability-probe.mjs) (lines 15-28) re-implements `GATING_BANDS`, `riskdesc` parsing, and `classKey` generation instead of sharing [src/findings/zap-report.ts](../../src/findings/zap-report.ts) (using default `Array.prototype.sort()` instead of `localeCompare`).
- **Evidence Outline:**
  - [tsconfig.json](../../tsconfig.json) (line 19): `"include": ["src/**/*.ts", "tests/**/*.ts"]`
  - [scripts/docker-utils.mjs](../../scripts/docker-utils.mjs) (lines 6-9) vs [src/findings/expected-classes.ts](../../src/findings/expected-classes.ts) (lines 16-25).
  - [scripts/run-repeatability-probe.mjs](../../scripts/run-repeatability-probe.mjs) (lines 15-28) vs [src/findings/zap-report.ts](../../src/findings/zap-report.ts) (lines 11, 41-83).
- **Impact Analysis:** Type regressions in the verdict CLI or Cucumber step definitions can pass `npm run verify` undetected. A future pin bump (`DAST-M1`) or verdict-model change could update one copy of the digests or risk-band parser while leaving the other stale.
- **Refactor Recommendation and Strategy:** Extend [tsconfig.json](../../tsconfig.json) `include` to `["src/**/*.ts", "tests/**/*.ts", "scripts/**/*.ts", "features/**/*.ts"]`. Add a unit test asserting that `scripts/docker-utils.mjs` image digests match `PINS` in `src/findings/expected-classes.ts` (or extract a shared `pins.json` / `.mjs` module). Either run `run-repeatability-probe.mjs` through `tsx` so it imports `normalise`/`gatingOnly`/`classKey` directly, or add a parity unit test.

---

## AG4-08 - LOW - Runtime/packaging mismatches, Windows `DEP0190` warning, container lifecycle ergonomics, and step glue polish

- **Risk Description/Explanation:** Several smaller operational and code-hygiene issues appear across packaging, scripts, and Screenplay glue:
  1. [package.json](../../package.json) (line 8) declares `"engines": { "node": ">=20" }`, whereas locked `@cucumber/cucumber@13.2.1` declares `"engines": { "node": "22 || 24 || >=26" }` ([package-lock.json](../../package-lock.json)), and both [README.md](../../README.md) (lines 46, 72) and [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (line 26) specify Node 24. Also, [package.json](../../package.json) omits `"license": "MIT"` even though [LICENSE](../../LICENSE) is MIT.
  2. [scripts/run-npm.mjs](../../scripts/run-npm.mjs) (line 25) uses `{ shell: true }` for its Windows fallback when `npm_execpath` is unset. Under Node 24.18.0 on Windows, [tests/run-npm.test.ts](../../tests/run-npm.test.ts) (lines 44-51) triggers `[DEP0190] DeprecationWarning` on every local `npm run verify`.
  3. [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) (line 18) and [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (line 27) use fixed container names (`juice-shop-bdd-target`, `juice-shop-dast-target`), undermining the concurrent-run comment on `getJuiceShopPort()` in [scripts/docker-utils.mjs](../../scripts/docker-utils.mjs) (line 27). Neither script installs `SIGINT`/`SIGTERM` handlers to tear down containers on Ctrl-C, and [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (line 68) runs ZAP with `-u root`, which leaves root-owned files in `reports/` on Linux dev hosts.
  4. [src/screenplay/call-juice-shop.ts](../../src/screenplay/call-juice-shop.ts) (line 22) and [features/support/hooks.ts](../../features/support/hooks.ts) (line 10) call `fetch()` without `AbortSignal.timeout(...)`; [features/steps/exploit.steps.ts](../../features/steps/exploit.steps.ts) (lines 21-24) accepts a parameterised `{string}` email in Gherkin but hard-codes `assert.equal(email, 'admin@juice-sh.op')` instead of parameterising the Question.
- **Evidence Outline:**
  - [package.json](../../package.json) (lines 1-9); locked `@cucumber/cucumber@13.2.1` engines (`22 || 24 || >=26`).
  - `npm run verify` output on Windows Node v24.18.0: `(node:17452) [DEP0190] DeprecationWarning: Passing args to a child process with shell option true can lead to security vulnerabilities...`.
  - [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) (line 18); [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (lines 27, 68); [scripts/docker-utils.mjs](../../scripts/docker-utils.mjs) (line 27).
  - [src/screenplay/call-juice-shop.ts](../../src/screenplay/call-juice-shop.ts) (line 22); [features/steps/exploit.steps.ts](../../features/steps/exploit.steps.ts) (lines 21-24).
- **Impact Analysis:** Advertised Node 20 compatibility is inaccurate; local Windows contributors see a security-related deprecation warning during normal verification; Ctrl-C during local Docker runs leaves containers behind; and concurrent BDD runs collide on the fixed container name.
- **Refactor Recommendation and Strategy:** Set `"engines": { "node": ">=24 <25" }` (or `"22 || 24 || >=26"`) and `"license": "MIT"` in [package.json](../../package.json); resolve the Windows fallback in `scripts/run-npm.mjs` without `shell: true` with an array of args (e.g. spawning `cmd.exe` with `['/d', '/s', '/c', ...]` or locating `npm-cli.js` relative to `process.execPath`); add `SIGINT`/`SIGTERM` teardown hooks and port-scoped container names; pass `AbortSignal.timeout(15_000)` to `fetch`; and parameterise `TheInjectionYieldedSessionFor(email)`.

---

## AG4-09 - LOW - Documentation drift across backlog header, binding design note, README, and `cucumber.mjs`

- **Risk Description/Explanation:** Multiple project documents conflict with [docs/backlog.md](../../docs/backlog.md) v15 or with current repository behaviour:
  1. [docs/backlog.md](../../docs/backlog.md) (line 18) header prose still cites `npm run verify (typecheck + 21 unit tests)` from DAST-M4, whereas DAST-M5 (line 197) and current `npm run verify` execute **27 unit tests**.
  2. [docs/dast-lane-design.md](../../docs/dast-lane-design.md) still states that SQLi is "Not yet verified by probe" and scenario 3 is "XSS or broken access control" (lines 166-175), that the scan report is "committed to the repo" (line 195, whereas [.gitignore](../../.gitignore) line 2 ignores `reports/`), that BDD runs "against the same container" (line 207, whereas CI runs separate scan and BDD containers), that `npm run verify` includes "lint" (line 216, whereas no linter exists), and that Phase 1 is "current" with Phases 2-5 "planned" (lines 238-246).
  3. [README.md](../../README.md) (line 47) retains PR-specific prose copied from the workflow plan ("For this workflow change use existing CI for the pinned disposable training target"), and line 120 still says "see `LICENSE` (added at publication)".
  4. [cucumber.mjs](../../cucumber.mjs) (line 2) inaccurately comments that "the SQL-injection bypass seeds the token the IDOR scenario reuses", whereas [features/support/world.ts](../../features/support/world.ts) creates a fresh `Actor` per scenario and Scenario 4 obtains its own token via its `Given` step ([features/exploits.feature](../../features/exploits.feature) line 28).
  5. [docs/implementation-plans/2026-10-07_dast-m5-windows-safe-repeatability-probe.md](../../docs/implementation-plans/2026-10-07_dast-m5-windows-safe-repeatability-probe.md) (line 32) inaccurately states "`scripts/run-scan.mjs` uses a private Docker network and no host ports", whereas [scripts/run-scan.mjs](../../scripts/run-scan.mjs) line 49 binds `-p 3000:3000`. (Note: plan bodies are immutable once approved; note this in future work rather than editing historical plans.)
  6. Cross-boundary observation outside this repository: `portfolio-prompts/registry.yml` still lists `21 unit tests`, `Closed 2026-09-10`, and `Latest handover is v4` even though handover v5 was published on 2026-11-07.
- **Evidence Outline:**
  - [docs/backlog.md](../../docs/backlog.md) (line 18 vs line 197).
  - [docs/dast-lane-design.md](../../docs/dast-lane-design.md) (lines 166-175, 195, 207, 216, 238-246).
  - [README.md](../../README.md) (lines 47, 120).
  - [cucumber.mjs](../../cucumber.mjs) (line 2); [features/support/world.ts](../../features/support/world.ts) (lines 6-13); [features/exploits.feature](../../features/exploits.feature) (line 28).
- **Impact Analysis:** Contradictory operational claims undermine the portfolio's "documentation matches reality" standard and confuse engineers trying to follow the binding design note.
- **Refactor Recommendation and Strategy:** Reconcile [docs/backlog.md](../../docs/backlog.md) header test count and audit status; append a short "Current state" amendment to [docs/dast-lane-design.md](../../docs/dast-lane-design.md) preserving original v0.1 decision history; clean up [README.md](../../README.md) (lines 47, 120) and the inaccurate comment in [cucumber.mjs](../../cucumber.mjs) (line 2); and refresh the external `portfolio-prompts/registry.yml` row in a separate portfolio-prompts PR when the owner approves.

---

[<- Previous: Executive Summary](01_EXECUTIVE_SUMMARY.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z.md) | [Next: Project Review ->](03_PROJECT_REVIEWS/PROJECT_001_JUICE_SHOP_DAST_AUTOMATION.md)
