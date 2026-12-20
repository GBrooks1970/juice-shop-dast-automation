# juice-shop-dast-automation

**Dynamic Application Security Testing (DAST)** — running [OWASP ZAP](https://www.zaproxy.org/) against
[OWASP Juice Shop](https://owasp.org/www-project-juice-shop/), asserting the scan detects the
vulnerability classes the target is known to contain, and publishing the scan report.

> ## ⚠️ About the target — please read
>
> **OWASP Juice Shop is an intentionally vulnerable application.** It is published by OWASP as a
> training and demonstration target, deliberately built to contain security flaws. **It is not a real
> product**, and every finding reported here is **expected** — that is the entire purpose of the target.
>
> **Nothing in this repository reports on the security of any real system**, and no third-party system
> is ever scanned. The scan target is hard-coded to a locally-booted container.

## Development Workflow

The project is temporarily active under `DAST-M6` (reconciling security-boundary, dependency-audit,
and fail-closed gate improvements; see [docs/backlog.md](docs/backlog.md)). Follow the
[lane design and decisions](docs/dast-lane-design.md). Keep dormant triggers
separate from authorised work. Label all findings as evidence from the
deliberately vulnerable training application.

When starting, resuming or delegating work, answer these questions.

  - **What is current?** Reconcile the [backlog](docs/backlog.md), branch, PRs,
    checks, latest handover and [plan index](docs/implementation-plans/_index.md).
    Ask the maintainer for missing evidence. Resolve conflicts before proceeding.
  - **Is a plan required?** Plan substantive changes, including dependencies and
    documentation policy. Within existing authority, read-only investigation,
    planning, meaning-preserving typos, factual status updates and routine records
    are exempt. Record why an exemption applies. Keep all local checks.
  - **Who approved this version?** Use the [template](docs/templates/implementation-plan.template.md).
    Save the design, index it, present it in full and stop for explicit owner
    approval. Record the decision and commit the approved plan and index before
    implementation. Keep private evidence with the maintainer.
  - **May work continue?** Check the item, version, scope, decision and approval
    commit each time. A worklist or passing build cannot grant approval. Stop on
    missing, stale, withdrawn or superseded authority. Respect all recorded holds.
    For material changes link a new version and seek fresh approval. Unattended
    workers must report the blocker and skip dependent work.

### Project checks

Use the [CI workflow](.github/workflows/ci.yml) for the exact steps and pins.

Use Node 24, `npm ci` and `npm run verify` for the Docker-free typecheck and unit/CLI
negative-control checks, plus `npm run bdd:dry` and `npm audit`. In CI, `ci.yml` gates pull
requests on verification, `npm audit --audit-level=high`, the zero-host-port private-network ZAP
passive baseline scan, parsed verdict, loopback-only BDD confirmations, and failure-retaining raw
report upload, while publishing framed `index.html` and `zap-report.html` to GitHub Pages only on
passing `main` pushes. Weekly dependency auditing runs via
[`.github/workflows/dependency-audit.yml`](.github/workflows/dependency-audit.yml)
(`--audit-level=moderate` with JSON evidence uploaded `if: always()`). The scanner exit code alone
cannot establish the verdict. Keep the target isolated. Do not substitute an external service,
weaken the checks or dispatch a repeatability run under routine authority.

### Delivery and handover

Work on a branch. Record the tested revision and every failed, blocked or skipped
check alongside passing evidence. Open a draft PR within the agreed scope.
The owner decides each merge separately. Verify the resulting main commit,
CI and applicable Pages content before recording delivery. Append actual
results and differences to the approved plan. Reconcile the index and affected
records. For handover, cite
[implementation logs](docs/implementation-logs/) and the plan Outcome.
State the next permitted action and outstanding owner decisions.

## Status

**Working.** The ZAP passive baseline scan, the positive-detection verdict, and four BDD
exploit-confirmation scenarios all run against the pinned target in CI. See
[docs/backlog.md](docs/backlog.md) for the phased plan and status.

## Running it locally

Requires Docker and Node 24.

```bash
npm ci
npm run verify        # typecheck + unit tests (Docker-free, fast)
npm run dast          # boot Juice Shop, run the ZAP baseline, apply the verdict
npm run scan:repeatability # require 3 identical fresh-container DAST verdicts
npm run bdd           # boot Juice Shop, run the exploit-confirmation scenarios
npm run pages:build   # build the labelled report site from the last scan
```

Each Docker-backed iteration boots the pinned container, runs, and tears it down. The repeatability
probe is fail-closed evidence, not a retry: any failed iteration fails the probe. The pass/fail
signal is `npm run scan:verdict` (which parses the report), **not** ZAP's exit code — that is always
non-zero on this deliberately-vulnerable target.

## What it will demonstrate

Two complementary halves, deliberately paired:

| Half | Proves |
| --- | --- |
| **ZAP passive baseline scan** | that the DAST tooling detects real **security-misconfiguration and information-disclosure** classes — breadth, plus the published report, with no attack traffic |
| **BDD confirmation scenarios** | that specific **documented vulnerabilities are genuinely exploitable** — the active-exploitation proof a passive scan structurally cannot provide |

A passive baseline does not attack, so it detects none of the injection classes; the honest split above
is stated wherever results appear rather than blurred into a single "finds vulnerabilities" claim.

The gate is **positive detection**: on an intentionally-vulnerable target, "zero findings" is impossible,
so the meaningful assertion is that the expected classes **are** found — proving the scanner works —
with a new-class guard for anything unexpected.

## Pinned versions

The expected-findings contract is valid only for these pinned images:

| Component | Version |
| --- | --- |
| OWASP Juice Shop | 20.1.1 (digest-pinned) |
| OWASP ZAP | 2.17.0 (digest-pinned) |

## Documentation

- [docs/dast-lane-design.md](docs/dast-lane-design.md) — binding design note (SDD; written before code)
- [docs/backlog.md](docs/backlog.md) — phased delivery plan and status

## Licensing

This repository is licensed under the **MIT License** — see [LICENSE](LICENSE). The tools and
target are used as pinned upstream images and are not redistributed here — OWASP Juice Shop is
**MIT**, OWASP ZAP is **Apache-2.0**.
