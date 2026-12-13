# Code Review: juice-shop-dast-automation

[Next: Executive Summary ->](01_EXECUTIVE_SUMMARY.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:39Z
**Baseline:** `94d793618b2c8ac7b7af5526347589a5bc2ccb1e` (`main`)
**Overall Grade:** B-
**Scope:** Full single-repository review of source code, BDD specifications, Node orchestration scripts, unit tests, CI workflows, dependencies, licence metadata, and project documentation against [docs/backlog.md](../../docs/backlog.md) (v15).

## Review Metadata

- **Repository:** `juice-shop-dast-automation` (`GBrooks1970/juice-shop-dast-automation`)
- **Review Directory:** `.review/CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z/`
- **Authoritative Status Source:** [docs/backlog.md](../../docs/backlog.md) (v15, 2026-12-13)
- **Lightweight Validation Executed:** `npm run verify` (PASS: `tsc --noEmit` + 27/27 unit tests in 3 files), `npm run bdd:dry` (PASS: 4 scenarios / 11 steps bound, 1 hook), `npm audit` (FAIL: exit 1, 4 vulnerabilities: 2 high, 2 moderate), `npm outdated` (exit 1, 5 packages behind wanted/latest), `npx tsc --noEmit --listFilesOnly`, explicit strict `tsc` check on omitted TypeScript files (exit 0), lockfile licence inventory (186 packages), and tracked-file secret scan (42 files, 0 hits).
- **Explicitly Skipped:** Docker-backed executions (`npm run dast`, `npm run scan`, `npm run scan:repeatability`, and `npm run bdd`) were intentionally skipped in this lightweight review because they boot Docker containers. No live container scan or live exploit execution was performed.
- **Target Framing Note:** OWASP Juice Shop is an intentionally vulnerable training target published by OWASP, not a real product. Findings below concern the quality, containment, reliability, and accuracy of this test automation harness, not the security posture of any real system.

## Table of Contents

1. [Executive Summary](01_EXECUTIVE_SUMMARY.md) - High-level verdict on design quality, code quality, strengths, pedagogical value, and validation scope.
2. [Risks and Issues](02_RISKS_AND_ISSUES.md) - Nine prioritised findings (`AG4-01` through `AG4-09`) from high to low severity, each with file/line evidence, impact analysis, and remediation strategy.
3. [Project Review: juice-shop-dast-automation](03_PROJECT_REVIEWS/PROJECT_001_JUICE_SHOP_DAST_AUTOMATION.md) - Single-repository assessment covering architecture, Screenplay quality, deferred/candidate coverage (`DAST-C1`, `DAST-M1`, `DAST-M2`), runtime lifecycle, auth/data assumptions, CI, backlog alignment, and dependencies/licences.
4. [Cross-Project Analysis](04_CROSS_PROJECT_ANALYSIS.md) - Cross-cutting analysis across nine dimensions within this repository (suite, scripts, Docker lifecycle, CI workflows, Pages publisher, and docs).
5. [Recommendations](05_RECOMMENDATIONS.md) - Prioritised refactors mapped to risk IDs, immediate next steps, future ideas, and recorded unattended owner questions.
6. [Architecture Assessment](06_ARCHITECTURE_ASSESSMENT.md) - Evaluation against Test Pyramid, SOLID, KISS, YAGNI, REST + OpenAPI, ISTQB strategies, and pedagogical comments.
7. [Migration Plans](07_MIGRATION_PLANS.md) - Three bounded implementation plans covering specification/contract consolidation, container containment and local development, and CI/dependency governance.
8. [Annex: Evidence and Metrics](ANNEX/EVIDENCE_AND_METRICS.md) - Verbatim command outputs, `npm audit` advisory breakdown, `npm outdated` table, lockfile licence inventory, backlog contradiction matrix, and unattended questions.

## Structure Summary

This review follows the portfolio single-repository code-review contract. [03_PROJECT_REVIEWS/](03_PROJECT_REVIEWS/) contains only [PROJECT_001_JUICE_SHOP_DAST_AUTOMATION.md](03_PROJECT_REVIEWS/PROJECT_001_JUICE_SHOP_DAST_AUTOMATION.md), and [04_CROSS_PROJECT_ANALYSIS.md](04_CROSS_PROJECT_ANALYSIS.md) examines cross-cutting seams inside the single repository (findings evaluator, Screenplay BDD layer, Node Docker orchestration, GitHub Actions workflows, Pages publisher, and documentation). Generated directories (`node_modules/`, `reports/`, `repeatability-reports/`, `site/`) and historical review bundles were excluded from manual review, though prior review outcomes were cross-checked against current `main`.

## Key Findings

- **HIGH (`AG4-01`, Backlog Contradiction):** `npm audit` fails with 4 dev-only vulnerabilities (2 High: `source-map-js@1.2.1` `GHSA-68fv-2mgg-jv7q`, `vite@8.3.0` `GHSA-587h-7wmj-h5pm` plus 5 moderate/low advisories; 2 Moderate: `@vitest/mocker@4.1.11` / `vitest@4.1.11` `GHSA-qxg6-89mg-rqv8`, `GHSA-xp26-3454-mjgp`). This directly contradicts [docs/backlog.md](../../docs/backlog.md) (lines 17-19, 116-124), which still claims zero `npm audit` vulnerabilities and `Resting` status even though the advisories were already observed on 2026-12-08 in [docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md](../../docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md) (lines 84-85). CI runs no `npm audit` gate.
- **HIGH (`AG4-02`, Safety Boundary):** Both container launchers publish the intentionally vulnerable Juice Shop container without a loopback host IP (`-p 3000:3000` in [scripts/run-scan.mjs](../../scripts/run-scan.mjs) line 49; `-p ${PORT}:3000` in [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs) line 30), and [src/screenplay/target.ts](../../src/screenplay/target.ts) (line 10) accepts any unvalidated `JUICE_SHOP_URL` for active SQLi, poison-null-byte, and IDOR exploits, weakening the local-only safety guarantee in [docs/dast-lane-design.md](../../docs/dast-lane-design.md) (lines 180-185).
- **MEDIUM (`AG4-03`, Container Leak on Failure):** [scripts/run-scan.mjs](../../scripts/run-scan.mjs) (line 86) calls `process.exit(1)` inside `try` when `report.json` or `report.html` is absent, bypassing its own `finally { teardown(); }` block (line 90) and leaving the vulnerable container and Docker network running.
- **MEDIUM (`AG4-04`, Guard Evasion and Untested CLI Failure Paths):** [src/findings/zap-report.ts](../../src/findings/zap-report.ts) (lines 50-53, 64) silently downgrades unknown risk labels to `Informational` and drops alerts lacking `pluginid` or `alert`, permitting malformed alerts to evade the new-class guard. In addition, negative CLI failure paths in `scripts/check-findings.ts`, `scripts/build-pages.ts` (`main()`), and `scripts/run-scan.mjs` remain untested (recently logged as unauthorised candidate `DAST-C1`).
- **MEDIUM (`AG4-05`, Unlabelled Direct ZAP Report and CI Failure Artefact Loss):** [scripts/build-pages.ts](../../scripts/build-pages.ts) (line 128) copies `reports/report.html` verbatim to `site/zap-report.html` without injecting the mandatory framing banner, leaving deep links unlabelled (R1). Meanwhile, [.github/workflows/ci.yml](../../.github/workflows/ci.yml) (line 55) skips raw report upload when `scan:verdict` or `bdd` fails, and [.github/workflows/dast-repeatability.yml](../../.github/workflows/dast-repeatability.yml) (lines 25-31) never uploads per-run reports as artefacts.

## Navigation Guide

- **Portfolio reviewers and hiring managers:** Start with [01_EXECUTIVE_SUMMARY.md](01_EXECUTIVE_SUMMARY.md) and [06_ARCHITECTURE_ASSESSMENT.md](06_ARCHITECTURE_ASSESSMENT.md) for architectural judgement, framing discipline, and strengths/gaps.
- **Engineers planning remediation:** Read [02_RISKS_AND_ISSUES.md](02_RISKS_AND_ISSUES.md), cross-reference [05_RECOMMENDATIONS.md](05_RECOMMENDATIONS.md) and [07_MIGRATION_PLANS.md](07_MIGRATION_PLANS.md), and consult [ANNEX/EVIDENCE_AND_METRICS.md](ANNEX/EVIDENCE_AND_METRICS.md) for verbatim validation outputs and recorded owner questions.

---

[Next: Executive Summary ->](01_EXECUTIVE_SUMMARY.md)
