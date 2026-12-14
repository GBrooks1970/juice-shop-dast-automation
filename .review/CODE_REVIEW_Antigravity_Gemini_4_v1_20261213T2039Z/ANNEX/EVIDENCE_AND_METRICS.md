# Annex: Evidence and Metrics

[<- Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:39Z
**Baseline:** `94d793618b2c8ac7b7af5526347589a5bc2ccb1e` (`main`)

## 1. Validation Commands Executed (Lightweight, Docker-Free)

Host runtime: Windows, Node `v24.18.0`, npm `11.16.0`. All Docker-backed commands (`npm run dast`, `npm run scan`, `npm run scan:repeatability`, `npm run bdd`) were intentionally skipped per lightweight-review scope.

| Command | Exit | Result | Key Observed Output |
| --- | ---: | --- | --- |
| `npm run verify` | 0 | PASS | `tsc --noEmit` clean; Vitest v4.1.11: 3 files, 27/27 tests passed in 3.40s; emitted `[DEP0190] DeprecationWarning` on Windows during `tests/run-npm.test.ts` fallback test |
| `npm run bdd:dry` | 0 | PASS | 1 hook (1 skipped), 4 scenarios (4 skipped), 11 steps (11 skipped) in 0.27s; zero undefined or ambiguous steps |
| `npm audit` | 1 | FAIL | 4 vulnerabilities (2 high, 2 moderate), all dev-only, all fixable via `npm audit fix` |
| `npm outdated` | 1 | INFO | 5 direct devDependencies behind wanted or latest releases |
| `npx tsc --noEmit --listFilesOnly` | 0 | PASS | Listed 12 repository `.ts`/`.d.mts` files; confirmed 4 executable `.ts` files omitted (`scripts/check-findings.ts`, `features/steps/exploit.steps.ts`, `features/support/hooks.ts`, `features/support/world.ts`) |
| Strict `tsc --noEmit` on the 4 omitted `.ts` files | 0 | PASS | Zero TypeScript errors across the 4 omitted files under the repository's `tsconfig.json` flags |
| Tracked-file secret scan (Node regex over `git ls-files`) | 0 | PASS | 42 tracked files scanned (excluding `package-lock.json` and `.review/`); 0 secret/token pattern hits |
| `gh run list --limit 8` | 0 | INFO | Latest `main` `ci` run `49120043868` (2026-12-13T14:13:25Z, commit `94d7936`) completed `success` in 2m47s; latest `DAST repeatability probe` run `42342917086` (2026-11-07) completed `success` in 4m24s; 0 open PRs |

## 2. `npm audit` Advisory Inventory (2026-12-13)

| Package | Locked Version | Scope | Severity | Advisories | Fix Available |
| --- | --- | --- | --- | --- | --- |
| `source-map-js` | `1.2.1` | dev transitive | HIGH | `GHSA-68fv-2mgg-jv7q` (CVSS 7.5, CWE-1284: event-loop DoS via indexed source-map section offsets) | Yes (`npm audit fix`) |
| `vite` | `8.3.0` | dev transitive | HIGH | `GHSA-587h-7wmj-h5pm` (High, CWE-77); `GHSA-698v-4r3x-3vcv` (Moderate, CWE-78); `GHSA-r825-w8mm-5pxw` (Moderate, CWE-88); `GHSA-rq7h-c2jc-7f22` (Moderate, CWE-22/284); `GHSA-vfpm-58rq-9qcg` (Moderate, CWE-22/200/209); `GHSA-9jrq-w75r-8gcw` (Low, CWE-80) | Yes (`npm audit fix`) |
| `@vitest/mocker` | `4.1.11` | dev transitive | MODERATE | `GHSA-qxg6-89mg-rqv8` (CVSS 4.7, CWE-94/116/306); `GHSA-xp26-3454-mjgp` (CVSS 5.9, CWE-22: Windows backslash traversal) | Yes (`npm audit fix`) |
| `vitest` | `4.1.11` | dev direct | MODERATE | Direct parent of vulnerable `@vitest/mocker <=4.1.11` | Yes (`npm audit fix` -> `4.1.12`) |

## 3. Direct Dependency Freshness (`npm outdated`, 2026-12-13)

| Package | Declared Range | Locked Current | Wanted | Latest | Locked Node Engine |
| --- | --- | --- | --- | --- | --- |
| `@cucumber/cucumber` | `^13.2.1` | `13.2.1` | `13.3.0` | `13.3.0` | `22 \|\| 24 \|\| >=26` |
| `@types/node` | `^24.3.0` | `24.13.3` | `24.19.5` | `26.6.12` | n/a |
| `tsx` | `^4.20.0` | `4.23.9` | `4.23.16` | `4.23.16` | `>=18.0.0` |
| `typescript` | `^5.9.2` | `5.9.3` | `5.9.3` | `7.0.2` | `>=14.17` |
| `vitest` | `^4.1.11` | `4.1.11` | `4.1.12` | `5.1.2` | `^20.0.0 \|\| ^22.0.0 \|\| >=24.0.0` |

Note: `package.json` declares `"overrides": { "nanoid": "^3.3.18" }`, currently resolving `nanoid@3.3.19` under `postcss@8.5.28`.

## 4. Licence Inventory (`LICENSE` and `package-lock.json`)

- **Repository licence:** MIT ([LICENSE](../../../LICENSE), Copyright (c) 2026 Gary Brooks). [package.json](../../../package.json) omits `"license": "MIT"` (`AG4-08`).
- **Upstream container images (not redistributed):** OWASP Juice Shop 20.1.1 (MIT), OWASP ZAP 2.17.0 (Apache-2.0).
- **Locked npm packages (186 total, all devDependencies):**
  - `MIT`: 151
  - `MPL-2.0`: 12 (`lightningcss@1.33.0` and 11 optional platform binaries, dev-only transitive via Vite)
  - `Apache-2.0`: 7
  - `ISC`: 6
  - `BSD-3-Clause`: 3
  - `(MIT OR CC0-1.0)`: 3
  - `BlueOak-1.0.0`: 1
  - `BSD-2-Clause`: 1
  - `CC0-1.0`: 1
  - `CC-BY-3.0`: 1 (`spdx-exceptions@2.5.0`, dev-only metadata package)

## 5. Backlog Contradiction Matrix (`docs/backlog.md` v15 vs Observed Reality)

| Claim in `docs/backlog.md` (v15) | Line(s) | Observed Reality at `94d7936` | Risk ID |
| --- | --- | --- | --- |
| "achieving zero vulnerabilities on `npm audit`" and "0 outstanding items / Resting" | 17-19, 116-124, 178 | `npm audit` exits 1 with 4 vulnerabilities (2 High, 2 Moderate), already noticed on 2026-12-08 in [docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md](../../../docs/implementation-plans/2026-12-08_lifecycle-p7-b2-workflow.md) lines 84-85 | `AG4-01` |
| Header summary: "`npm run verify` (typecheck + 21 unit tests)" | 18 | `npm run verify` runs **27 unit tests** across 3 files (as recorded under DAST-M5 at line 197) | `AG4-09` |
| Binding design note [docs/dast-lane-design.md](../../../docs/dast-lane-design.md) referenced as governing contract | 23 | Design note still says Phase 1 is current, SQLi is unverified, XSS is a candidate, reports are committed, BDD shares the scan container, and `verify` runs lint | `AG4-09` |
| Standing control R1: mandatory framing on every surface | 269-271 | `README.md` and `site/index.html` carry framing, but `site/zap-report.html` is copied verbatim without framing ([scripts/build-pages.ts](../../../scripts/build-pages.ts) line 128) | `AG4-05` |
| Unauthorised candidate `DAST-C1`: untested CLI failure paths | 222-243 | Confirmed accurate: `scripts/check-findings.ts`, `scripts/build-pages.ts` (`main()`), and `scripts/run-scan.mjs` lack negative-control unit tests | `AG4-04` |

## 6. Codebase Size Snapshot

| Area | Files | Total Lines |
| --- | ---: | ---: |
| `src/findings/` | 3 | 209 |
| `src/screenplay/` | 4 | 224 |
| `features/` (`.feature` + steps + support) | 4 | 128 |
| `scripts/` (`.ts`, `.mjs`, `.d.mts`) | 8 | 499 |
| `tests/` (`.ts`, excluding JSON fixtures) | 3 | 268 |
| `.github/workflows/` | 2 | 135 |

---

[<- Previous: Migration Plans](../07_MIGRATION_PLANS.md) | [Back to Index](../00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z.md)
