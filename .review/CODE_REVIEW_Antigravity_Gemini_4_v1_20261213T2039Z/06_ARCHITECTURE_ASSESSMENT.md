# Architecture Assessment

[<- Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z.md) | [Next: Migration Plans ->](07_MIGRATION_PLANS.md)

**Reviewer:** AI assistant (Antigravity Gemini 4)
**Date:** 2026-12-13T20:39Z
**Baseline:** `94d793618b2c8ac7b7af5526347589a5bc2ccb1e` (`main`)

## 1. Test Pyramid

- **Well-shaped base for a DAST showcase:** The fast, Docker-free Vitest layer (27 unit tests in 3.40s) validates the pure findings evaluator ([tests/verdict.test.ts](../../tests/verdict.test.ts)), the mandatory Pages framing banner ([tests/build-pages.test.ts](../../tests/build-pages.test.ts)), and Windows/Linux npm invocation ([tests/run-npm.test.ts](../../tests/run-npm.test.ts)).
- **Appropriate top-of-pyramid container budget:** Heavyweight container work is concentrated into one passive ZAP baseline scan (`npm run scan`) plus four focused HTTP BDD exploit confirmations (`npm run bdd`) that run in CI rather than inside `npm run verify`.
- **Missing middle layer (CLI/script integration contracts):** Entry points that wire filesystem, JSON parsing, exit codes, and Docker commands ([scripts/check-findings.ts](../../scripts/check-findings.ts), [scripts/build-pages.ts](../../scripts/build-pages.ts) `main()`, [scripts/run-scan.mjs](../../scripts/run-scan.mjs), [scripts/docker-utils.mjs](../../scripts/docker-utils.mjs)) and the Screenplay layer ([src/screenplay/](../../src/screenplay/)) currently have zero unit or mocked-boundary tests (`AG4-03`, `AG4-04`, `DAST-C1`).

## 2. SOLID Principles

- **Single Responsibility Principle (SRP):** Mostly strong. [src/findings/zap-report.ts](../../src/findings/zap-report.ts) models and normalises reports; [src/findings/expected-classes.ts](../../src/findings/expected-classes.ts) holds contract data; [src/findings/verdict.ts](../../src/findings/verdict.ts) evaluates and formats verdicts; [src/screenplay/core.ts](../../src/screenplay/core.ts) provides actor mechanics. Mild SRP bleed appears in [scripts/build-pages.ts](../../scripts/build-pages.ts), which mixes pure HTML rendering (`framingBanner`, `renderIndex`) with CLI I/O (`main()`) and evaluates the report twice (lines 42 and 119).
- **Open/Closed Principle (OCP):** Good in the findings evaluator: `evaluate(report, expected = EXPECTED_CLASSES)` accepts injected expectation tables, enabling unit tests to extend or alter expected classes without editing production code ([src/findings/verdict.ts](../../src/findings/verdict.ts) lines 29-32). Weakened in [features/steps/exploit.steps.ts](../../features/steps/exploit.steps.ts) (lines 21-24), where a parameterised Gherkin step hard-codes `assert.equal(email, 'admin@juice-sh.op')` against a fixed `TheInjectionYieldedAdminSession` Question.
- **Liskov Substitution Principle (LSP):** Clean. All `Task` and `Question<T>` implementations honour their interface contracts without throwing unexpected subtype preconditions, and `DastWorld` cleanly extends Cucumber's `World` ([features/support/world.ts](../../features/support/world.ts) lines 6-13).
- **Interface Segregation Principle (ISP):** Strong. `Task` (`performAs`), `Question<T>` (`answeredBy`), and `ZapReport` (only `site`/`alerts`/`pluginid`/`alert`/`riskdesc`) expose minimal, single-purpose contracts.
- **Dependency Inversion Principle (DIP):** Strong inside `src/findings/` and `scripts/run-npm.mjs` (`npmInvocation` accepts `env`, `platform`, `execPath` for deterministic unit testing). Weak in [scripts/run-scan.mjs](../../scripts/run-scan.mjs), [scripts/run-bdd.mjs](../../scripts/run-bdd.mjs), [scripts/check-findings.ts](../../scripts/check-findings.ts), and [scripts/build-pages.ts](../../scripts/build-pages.ts) (`main()`), which call `node:fs` and `node:child_process` directly at module level, preventing dependency-injected failure tests (`DAST-C1`).

## 3. KISS (Keep It Simple, Stupid)

- **Excellent restraint in core runtime choices:** Hand-rolling a 63-line Screenplay core ([src/screenplay/core.ts](../../src/screenplay/core.ts)) over native Node `fetch` avoids Playwright/Serenity browser overhead for HTTP-only exploit confirmations, keeping `npm run bdd:dry` at 0.27s and CI BDD execution around 5 seconds.
- **Simple, readable pure functions:** `normalise()`, `gatingOnly()`, `evaluate()`, and `formatVerdict()` are concise, deterministic, and understandable in minutes.
- **Avoidable complexity from dual script languages:** Mixing `.mjs` scripts (with hand-maintained `.d.mts` declarations) and `.ts` scripts (`tsx`) introduces subtle friction, driving duplicated ZAP JSON parsing in [scripts/run-repeatability-probe.mjs](../../scripts/run-repeatability-probe.mjs) (`AG4-07`).

## 4. YAGNI (You Aren't Gonna Need It)

- **Disciplined avoidance of speculative features:** No active ZAP scan mode, no unused Docker Compose layer for single throw-away containers, no speculative external target configuration in `run-scan.mjs`, and unused `RawInstance` types from early prototyping were pruned in Gemini v1 remediation.
- **Minimal unused surface:** `RawAlert.count` in [src/findings/zap-report.ts](../../src/findings/zap-report.ts) (line 17) is never read by any code (explicitly excluded from `FindingClass` per design note section 4) and can be omitted or documented as informational-only.
- **Unfinished concurrency hook:** `getJuiceShopPort()` in [scripts/docker-utils.mjs](../../scripts/docker-utils.mjs) (lines 29-37) advertises support for concurrent/CI runs, yet [scripts/run-scan.mjs](../../scripts/run-scan.mjs) ignores it and both launchers hard-code fixed container names (`AG4-08`).

## 5. REST + OpenAPI

- **N/A for owned OpenAPI specification:** OWASP Juice Shop is a third-party containerised target; this repository neither defines nor publishes an OpenAPI schema.
- **HTTP client hygiene:** [src/screenplay/call-juice-shop.ts](../../src/screenplay/call-juice-shop.ts) correctly sets `Content-Type: application/json` for POST login and `Authorization: Bearer ${token}` for `/rest/basket/{id}` ([src/screenplay/exploits.ts](../../src/screenplay/exploits.ts) lines 31, 85), and safely handles non-JSON responses (lines 24-29).
- **Missing transport resilience and validation:** Neither [src/screenplay/call-juice-shop.ts](../../src/screenplay/call-juice-shop.ts) nor [features/support/hooks.ts](../../features/support/hooks.ts) bounds `fetch` with `AbortSignal.timeout()`, and [src/screenplay/target.ts](../../src/screenplay/target.ts) does not validate `JUICE_SHOP_URL` as a loopback `http:` URL (`AG4-02`, `AG4-08`).

## 6. ISTQB Strategies

- **Equivalence partitioning:** Well applied in [tests/verdict.test.ts](../../tests/verdict.test.ts), partitioning ZAP inputs into expected gating classes, missing classes, unexpected classes, non-gating `Informational` classes, empty reports, and downgraded risk bands. However, invalid/malformed schema partitions (unrecognised `riskdesc`, missing `pluginid`, non-object JSON) are currently mapped to benign/ignored partitions rather than an explicit invalid-input error partition (`AG4-04`).
- **Boundary value analysis:** Partially applied. Empty report (`{ site: [] }`) is tested, while boundary cases around `getJuiceShopPort()` (`0`, negative numbers, `> 65535`, non-numeric strings), duplicate alerts across multiple `site[]` entries, and empty string `report.json` files are not unit-tested (`AG4-04`, `AG4-08`).
- **Decision table testing:** Implicitly realised in [tests/run-npm.test.ts](../../tests/run-npm.test.ts) across the 2x2 matrix (`npm_execpath` set/unset x `win32`/`linux`), and in `verdict.ts` across `(missing == 0 / > 0) x (unexpected == 0 / > 0)` (note: the simultaneous missing + unexpected case is covered in `formatVerdict` at line 135, good).
- **State transition testing:** Relevant to Scenario 4 (unauthenticated -> SQLi authenticated admin session -> unauthorised read of user 2's basket), though Scenario 3 lacks the pre-bypass negative state check (confirming direct `/ftp/coupons_2013.md.bak` returns 403 before `%2500.md` succeeds) (`AG4-06`).
- **Use case testing:** The four BDD scenarios map directly to canonical OWASP security use cases (A03 Injection, A05 Security Misconfiguration / sensitive files, A05 extension filter bypass, A01 Broken Access Control / IDOR), with clear inverted-polarity framing.

## 7. Pedagogical Comments

- **High teaching value across `src/` and `tests/`:** File headers and doc comments consistently explain *why* decisions exist (why `zap-baseline.py` exit status is non-zero, why `Informational` is excluded, why positive detection avoids vacuous zero-finding passes, why BDD polarity is inverted, and why `npm_execpath` avoids Windows `EINVAL`).
- **Two stale comments risk misleading learners:** [cucumber.mjs](../../cucumber.mjs) (line 2) inaccurately explains that Scenario 1 seeds a token reused by Scenario 4 (actually independent per `DastWorld` + Scenario 4's `Given`), and [src/findings/verdict.ts](../../src/findings/verdict.ts) (line 76) inaccurately tells readers that BDD proves `SQLi/XSS` (`AG4-06`, `AG4-09`).
- **Well-bounded comment density:** Comments illuminate architectural invariants without narrating obvious syntax; updating the two stale notes and reconciling [docs/dast-lane-design.md](../../docs/dast-lane-design.md) will restore end-to-end instructional accuracy.

---

[<- Previous: Recommendations](05_RECOMMENDATIONS.md) | [Back to Index](00_CODE_REVIEW_Antigravity_Gemini_4_v1_20261213T2039Z.md) | [Next: Migration Plans ->](07_MIGRATION_PLANS.md)
