# TDD Evidence: 010-png-export-fix

<!-- Written by tdd_check.py. Do not edit by hand: use the script's subcommands. -->

## Summary

_Generated from the tables below on 2026-12-12T06:38:58Z._

| Obligation | Requirements | Status | Tests | Latest result |
|------------|--------------|--------|-------|---------------|
| VO-001 | FR-001, SC-001, US1-AS1 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- | pass (#8) |
| VO-002 | FR-005, US1-AS2 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- | pass (#8) |
| VO-003 | FR-002, US1-AS3 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- | pass (#8) |
| VO-004 | FR-003, US1-AS4 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- | pass (#8) |
| VO-005 | FR-004 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- | pass (#8) |
| VO-006 | FR-006, FR-007, SC-002 | verified | e2e/export-png-matrix.spec.ts | pass (#2) |
| VO-007 | SC-003 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- | pass (#8) |

| Behaviour item | Scenario | Obligations | Status | Tests |
|----------------|----------|-------------|--------|-------|
| BI-001 | US1-AS1 | VO-001 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- |
| BI-002 | US1-AS2 | VO-002 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- |
| BI-003 | US1-AS3 | VO-003 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- |
| BI-004 | US1-AS4 | VO-004 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- |
| BI-005 | - | VO-005 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- |
| BI-006 | - | VO-006 | verified | e2e/export-png-matrix.spec.ts |
| BI-007 | - | VO-007 | verified | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts, e2e/export- |
| BI-008 | - | exemption FR-008 | exempt | - |

**Not verified**: FR-008 (exempt: see plan).

**Open decisions**: none. **Exceptions**: EX-01 no-meaningful-red on T002 for VO-001, VO-002, VO-006, VO-007; EX-02 no-meaningful-red on T004 for VO-003, VO-004; EX-03 no-meaningful-red on T005 for VO-005. **Expectation changes**: none.

**Item changes**: none.

**Pre-existing failures**: none.

## Baseline

| Seq | Command | Result | Pre-existing failures |
|-----|---------|--------|-----------------------|
| 1 | unit-all | pass | - |

## Test execution records

| Seq | Time | Task | Obligations | Phase | Command | Selector | Result | Valid | Classification | Files | Fingerprint | Note | Check |
|-----|------|------|-------------|-------|---------|----------|--------|-------|----------------|-------|-------------|------|-------|
| 1 | 2026-12-12T06:28:04Z | - | - | baseline | unit-all | - | pass | yes | - | - | - | - | 769542 |
| 2 | 2026-12-12T06:28:45Z | T010 | VO-006 | green | e2e | e2e/export-png-matrix.spec.ts | pass | yes | - | e2e/export-png-matrix.spec.ts | 5af89d | - | 91e61b |
| 3 | 2026-12-12T06:29:01Z | T007 | VO-001, VO-002, VO-003, VO-004, VO-005, VO-007 | green | e2e | e2e/export-png-matrix.spec.ts e2e/export-image.spec.ts | fail | no | environment | - | - | Two file paths were passed as one selector argument, so Playwright matched no tests; no test ran | 3cc7c0 |
| 4 | 2026-12-12T06:29:09Z | - | - | checkpoint | unit-all | - | pass | yes | - | - | - | - | 04714d |
| 5 | 2026-12-12T06:29:14Z | - | - | checkpoint | typecheck | - | pass | yes | - | - | - | - | 0f9ee0 |
| 6 | 2026-12-12T06:29:51Z | - | - | checkpoint | lint | - | pass | yes | - | - | - | - | 54977e |
| 7 | 2026-12-12T06:37:06Z | - | - | checkpoint | e2e-all | - | fail | no | unreliable | - | - | c4 zoom median 133 ms against a 129 ms limit in the full run; the same file passes 3 of 3 run alone, with no change to the code. The branch changes no app code. | ca9ada |
| 8 | 2026-12-12T06:38:47Z | T007 | VO-001, VO-002, VO-003, VO-004, VO-005, VO-007 | green | e2e | e2e/export- | pass | yes | - | - | - | - | 2fde1e |

## Exceptions

| ID | Time | Task | Obligations | Kind | Rationale | Alternative verification | Needs approval | Approved by |
|----|------|------|-------------|------|-----------|--------------------------|----------------|-------------|
| EX-01 | 2026-12-12T06:28:04Z | T002 | VO-001, VO-002, VO-006, VO-007 | no-meaningful-red | The fix was written and merged (pull request 13) before the feature had a Verification Plan, so the behaviour already holds and no failing-first run can be recorded. The pre-fix failures are in the spec under Diagnosis results. | The end-to-end tests are run and must pass | no | - |
| EX-02 | 2026-12-12T06:28:04Z | T004 | VO-003, VO-004 | no-meaningful-red | The behaviour already holds: the fix was merged before the feature had a Verification Plan | The end-to-end line-break and escaped-code checks are run and must pass | no | - |
| EX-03 | 2026-12-12T06:28:04Z | T005 | VO-005 | no-meaningful-red | The behaviour already holds: the error message predates this feature | The end-to-end forced-failure check is run and must pass | no | - |

## Expectation changes

| ID | Time | Task | Files | Requirements | Justification | Alters behaviour | Approved by | New fingerprint |
|----|------|------|-------|--------------|---------------|------------------|-------------|-----------------|

## Decisions

| ID | Opened | Question | Tasks | Status | Answer | Decided by | Resolved |
|----|--------|----------|-------|--------|--------|------------|----------|

## Behaviour items at baseline

| Item | Verified by | Fingerprint | Seq |
|------|-------------|-------------|-----|
| BI-001 | VO-001 | fbf572 | 1 |
| BI-002 | VO-002 | b9af32 | 1 |
| BI-003 | VO-003 | 24e2c2 | 1 |
| BI-004 | VO-004 | cc9e04 | 1 |
| BI-005 | VO-005 | 36ab69 | 1 |
| BI-006 | VO-006 | 6459bb | 1 |
| BI-007 | VO-007 | c2a031 | 1 |
| BI-008 | exemption FR-008 | 520f3d | 1 |

## Behaviour item changes

| ID | Time | Item | Requirements | Justification | Alters behaviour | Approved by | New fingerprint |
|----|------|------|--------------|---------------|------------------|-------------|-----------------|
