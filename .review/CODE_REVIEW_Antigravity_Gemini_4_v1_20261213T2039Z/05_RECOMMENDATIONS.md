# Recommendations

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:39Z
**Baseline:** `94d793618b2c8ac7b7af5526347589a5bc2ccb1e` (`main`)

All recommendations below are review proposals only; per [README.md](../../README.md) (Development Workflow) and [docs/backlog.md](../../docs/backlog.md), substantive changes require a saved implementation plan and explicit owner approval before implementation.

## 1. Recommended Refactors

- **Remediate active `npm audit` advisories and add a CI audit check (`AG4-01`, Priority: HIGH):** Open a bounded maintenance item (for example `DAST-M6`) to upgrade `vitest` (`4.1.12`) and refresh transitive `vite` and `source-map-js` in [package-lock.json](../../package-lock.json) via `npm audit fix`, confirm whether the `nanoid` override in [package.json](../../package.json) (line 30) is still required, prove `npm audit` exits 0 alongside green `npm run verify` and `npm run bdd:dry`, and add a CI or weekly scheduled audit job so advisories cannot drift silently again.
- **Enforce loopback-only containment and fail-safe teardown (`AG4-02`, `AG4-03`, Priority: HIGH/MEDIUM):** Bind host ports to `127.0.0.1:${PORT}:3000` in [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) (line 30), either remove host port publishing in [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (line 49) or bind `127.0.0.1` via `getJuiceShopPort()`, replace `process.exit(1)` inside `try` at [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (line 86) with a `failed` flag so `finally { teardown(); }` always runs, check `zap.error`, and add a strict loopback URL guard in [src/screenplay/target.ts](../../src/screenplay/target.ts) (line 10).
- **Harden ZAP report parsing and promote candidate `DAST-C1` (`AG4-04`, Priority: MEDIUM):** Add runtime schema validation in [src/findings/zap-report.ts](../../src/findings/zap-report.ts) so unrecognised risk labels, missing `pluginid`/`alert`, and non-object JSON fail closed instead of downgrading to `Informational`. Pair this with promoting candidate `DAST-C1` ([docs/backlog.md](../../docs/backlog.md) lines 222-243) to add CLI negative-control unit tests for `scripts/check-findings.ts`, `scripts/build-pages.ts` (`main()`), and `scripts/run-scan.mjs`.
- **Label `zap-report.html` directly and preserve CI failure artefacts (`AG4-05`, Priority: MEDIUM):** Inject `framingBanner(PINS)` into `site/zap-report.html` inside [scripts/build-pages.ts](../../scripts/build-pages.ts) (line 128) and assert it in [tests/build-pages.test.ts](../../tests/build-pages.test.ts). Update [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (line 55) to upload `reports/` on verdict/BDD failures as well as successes (assessing dormant trigger `DAST-M2` on `actions/upload-artifact` at the same time), and upload `repeatability-reports/` with `if: always()` in [.github/workflows/dast-repeatability.yml](../../.github/workflows/dast-repeatability.yml).
- **Strengthen Scenario 3 assertion and expand static/parity hygiene (`AG4-06`, `AG4-07`, `AG4-08`, `AG4-09`, Priority: MEDIUM/LOW):** Add a backup-body content check (and negative non-bypass 403 control) to Scenario 3 in [features/exploits.feature](../../features/exploits.feature), fix the inaccurate `SQLi/XSS` claim in [src/findings/verdict.ts](../../src/findings/verdict.ts) (line 76), include `scripts/**/*.ts` and `features/**/*.ts` in [tsconfig.json](../../tsconfig.json) (line 19), add digest/parser single-source parity, align `engines.node` and `"license": "MIT"` in [package.json](../../package.json), and reconcile documentation drift across [docs/backlog.md](../../docs/backlog.md), [docs/dast-lane-design.md](../../docs/dast-lane-design.md), [README.md](../../README.md), and [cucumber.mjs](../../cucumber.mjs).

## 2. Next Steps

- **Triage and decide lifecycle state:** Review `AG4-01` and `AG4-02` with the project owner and decide whether to transition `juice-shop-dast-automation` back from `Resting` to `Active` for a bounded hardening/maintenance pass (`DAST-M6` + `DAST-C1` + containment fixes).
- **Draft and approve an implementation plan before code edits:** Follow the local Development Workflow in [README.md](../../README.md) (lines 16-40) using [docs/templates/implementation-plan.template.md](../../docs/templates/implementation-plan.template.md), committing the approved plan and [docs/implementation-plans/_index.md](../../docs/implementation-plans/_index.md) before modifying scripts or dependencies.
- **Execute the high-priority security and containment slice first:** Land dependency remediation (`AG4-01`), loopback/URL containment (`AG4-02`), and `run-scan.mjs` `finally` teardown (`AG4-03`) together in a tightly scoped PR verified by `npm run verify`, `npm run bdd:dry`, `npm audit`, and full GitHub Actions `ci`.
- **Follow with assurance and documentation alignment:** Land `DAST-C1` CLI negative controls plus strict ZAP report validation (`AG4-04`), direct `zap-report.html` framing plus CI failure-artefact retention (`AG4-05`, including `DAST-M2` review), Scenario 3 body assertion (`AG4-06`), `tsconfig.json` expansion (`AG4-07`), and documentation/packaging cleanup (`AG4-08`, `AG4-09`).
- **Reconcile external portfolio records once merged:** After the project PRs merge, refresh the handover in `session-notes/` (v6) and update the project's row in `portfolio-prompts/registry.yml` (which still cites 21 unit tests and handover v4).

## 3. Future Project Ideas

- **Shared contract JSON for pin and expected-class governance:** Move image digests, versions, and expected classes into a single JSON/ESM data artefact consumed by both Node Docker launchers and TypeScript findings code so pin bumps (`DAST-M1`) touch exactly one file.
- **SARIF export alongside JSON/HTML reports:** Add an optional pure formatter in `src/findings/` that maps normalised ZAP findings into SARIF 2.1.0 for demonstration in GitHub Code Scanning / Security tab workflows (strictly labelled as an intentionally vulnerable training target).
- **Automated pin-drift advisory workflow:** Mirror `parabank-bank-automation`'s non-blocking scheduled pin-drift check to alert the maintainer when newer Juice Shop or ZAP upstream releases exist without auto-bumping digests or breaking the reviewed contract.
- **Unit test coverage reporting in `verify`:** Add lightweight Vitest coverage thresholds over `src/findings/` and `src/screenplay/` to prove branch coverage stays high without adding container overhead.

## Recorded Questions for the Owner (Unattended Review)

Because this review ran unattended, the following decisions are recorded here rather than waiting interactively:

1. **Lifecycle and `npm audit` remediation (`AG4-01`):** Should `juice-shop-dast-automation` reopen from `Resting` to `Active` with a new maintenance item (e.g. `DAST-M6`) to fix the 4 active dev-only `npm audit` vulnerabilities (`source-map-js`, `vite`, `@vitest/mocker`, `vitest`) and add a CI or scheduled `npm audit` check?
2. **Authorisation of candidate `DAST-C1` (`AG4-04`):** Should unauthorised candidate `DAST-C1` in [docs/backlog.md](../../docs/backlog.md) be promoted into an approved implementation plan alongside the `zap-report.ts` malformed-alert guard and `run-scan.mjs` teardown fix (`AG4-03`)?
3. **Scan container port strategy (`AG4-02`):** In [scripts/run-scan.mjs](../../scripts/run-scan.mjs), does the owner prefer removing host port publication entirely (probing Juice Shop readiness inside the private Docker network) or keeping a loopback-bound host port (`127.0.0.1:${PORT}:3000`)?
4. **Portfolio metadata and design-note reconciliation (`AG4-09`):** Does the owner want a follow-up PR in `portfolio-prompts` to update `registry.yml` (currently citing 21 unit tests and handover v4 instead of 27 unit tests and handover v5) and a versioned "Current state" amendment appended to [docs/dast-lane-design.md](../../docs/dast-lane-design.md)?

---

[<- Previous: Cross-Project Analysis](04_CROSS_PROJECT_ANALYSIS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z.md) | [Next: Architecture Assessment ->](06_ARCHITECTURE_ASSESSMENT.md)
