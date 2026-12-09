---
version: 1
created: 2026-12-08T20:35Z
updated: 2026-12-08T20:39Z
project: juice-shop-dast-automation
type: implementation-plan
item: LIFECYCLE-P7-B2
status: in-progress
approved: "2026-12-08"
approved-by: project owner
merge-authority: owner
delivered: in-progress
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
