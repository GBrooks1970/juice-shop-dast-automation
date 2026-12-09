---
version: 1
created: 2026-12-08T20:35Z
updated: 2026-12-09T14:26Z
project: juice-shop-dast-automation
type: implementation-plan
item: LIFECYCLE-P7-B2
status: implemented
approved: "2026-12-08"
approved-by: project owner
merge-authority: owner
delivered: "2026-12-09"
delivered-by: project owner
pull-request: https://github.com/GBrooks1970/juice-shop-dast-automation/pull/14
merge-commit: 409f6d67bc53d914029ed9b15bd39c363ba19e04
language: en-GB
---

# Juice Shop development workflow

## Goal and scope

A contributor with one checkout must be able to find the current decision,
verify a change and identify the next permitted action. Keep the existing
project status, specifications, pins, CI and product behaviour. This approval
covers documentation only. It does not reopen product work.

The project remains closed. DAST-M5 is complete. Follow the
[lane design and decisions](../dast-lane-design.md). Keep dormant triggers
separate from authorised work. Label all findings as evidence from the
deliberately vulnerable training application.

## Design and order

1. Commit this local edition and its [index](_index.md) before implementation.
   Preserve earlier rows and creation evidence.
2. Add Development Workflow to the [README](../../README.md). Link the
   [backlog](../backlog.md), decisions, checks and handover evidence. Keep
   local rules there to preserve the existing order of authority for gates.
3. Adapt the [plan template](../templates/implementation-plan.template.md).
   Explain exemptions, version approval, stop decisions, revision history,
   verification, rollback and delivery. Keep confidential decisions private.

## Verification

Check each new link against an isolated Git tree with exact spelling. Remove
the workflow heading and break the index link separately. Require both failures
and both repairs. Rehearse an indexed proposal and a linked replacement.
Missing or superseded authority must stop new, resumed and delegated work
without implementation edits. Check metadata, privacy, history and whitespace.

Use Node 24, `npm ci` and `npm run verify` for the Docker-free type and unit
checks. For this workflow change use existing CI for the pinned disposable
training target. Verify the scan, parsed verdict, BDD confirmations, retained
report and labelled Pages output. The scanner exit code alone cannot establish
the verdict. Keep the target isolated. Do not substitute an external service,
weaken the checks or dispatch a repeatability run under routine authority.

Where local prerequisites are missing, record the block and inspect equivalent
steps on the PR and merged revisions. Hold any uncovered requirement.

## Delivery and rollback

Submit a draft PR. Verify main CI, applicable Pages content and navigation
after the owner's merge decision. Record results, revisions and differences
in Outcome and update the index through review. Withdraw an unmerged draft
or revert guidance through review. Preserve the decision and valid navigation,
explain the reversal and repeat verification.

## Owner authorisation

The project owner approved version 1 for this scope on 8 December 2026.
This local edition was recorded afterwards. The maintainer holds the original
decision. Request it if authority is unclear. Each merge requires a separate
owner decision. Present material changes in a linked revision for fresh approval.

## Outcome

### 8 December 2026

Local approval record `46f84d0`.

On Node 24.21.0 the locked install and Docker-free verification passed,
including type checks and 27 unit tests. The install reported two moderate
and two high advisories. Dependencies stayed unchanged.

Docker was unavailable locally. Check the existing isolated CI evidence,
including the verdict, confirmations and retained report. The owner merge
decision and main and labelled Pages evidence remain outstanding.

### 9 December 2026

The owner merged [14](https://github.com/GBrooks1970/juice-shop-dast-automation/pull/14)
at 14:18:36 UTC as `409f6d6`. [Main CI](https://github.com/GBrooks1970/juice-shop-dast-automation/actions/runs/48322277458)
passed verification, isolated scan, parsed verdict, confirmations and deployment.
The raw report artefact was present (23,375 bytes). The
[training page](https://gbrooks1970.github.io/juice-shop-dast-automation/)
identified the intentionally vulnerable target and a passing detection verdict.
Both that page and the linked 9 December report returned HTTP 200. Product
work remains closed. No repeatability dispatch or external scan was made.

The merged tree matched the reviewed revision. The deployment identified
that merge. In an independent export the local links resolved by exact name.
Removing the workflow heading or index link failed the navigation check.
Restoring each passed. Only these delivery records await review for this item.
