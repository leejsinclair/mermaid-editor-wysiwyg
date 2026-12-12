# Plan: PNG export fails for some flowcharts

> Fast-tracked as a simple change. The plan is the spec's [Approach](./spec.md#approach); the tasks are in [tasks.md](./tasks.md).

## Verification Plan

Added after the fix was written (pull request 13), to bring the feature under the integrated TDD process. No failing-first run can be shown for behaviour that already holds, so those obligations carry `no-meaningful-red` exceptions in the evidence. The first run of the tests before the fix, with its failures, is in the spec under [Diagnosis results](./spec.md#diagnosis-results).

### Verification commands

| ID | Command | Scope | Source |
| --- | --- | --- | --- |
| unit | `npx vitest run {select}` | focused | package.json script `test` |
| unit-all | `npm test` | broad | package.json script `test` |
| e2e | `npx playwright test {select}` | focused | package.json script `test:e2e` |
| e2e-all | `npm run test:e2e` | broad | package.json script `test:e2e` |
| typecheck | `npm run typecheck` | broad | package.json script `typecheck` |
| lint | `npm run lint` | broad | package.json script `lint` |

### Verification obligations

| ID | Requirements | Scenario | Expected outcome | Level | Origin |
| --- | --- | --- | --- | --- | --- |
| VO-001 | FR-001, SC-001, US1-AS1 | US1-AS1 | The reported diagram saves as a PNG from both picture sources with no error | end-to-end | planned |
| VO-002 | FR-005, US1-AS2 | US1-AS2 | The reported diagram copies as a PNG from both picture sources with no error | end-to-end | planned |
| VO-003 | FR-002, US1-AS3 | US1-AS3 | A label with line breaks shows on the same number of lines in the PNG | end-to-end | planned |
| VO-004 | FR-003, US1-AS4 | US1-AS4 | Escaped codes give the same picture as the typed characters | end-to-end | planned |
| VO-005 | FR-004 | A picture cannot be made | An error message shows and the app stays usable | end-to-end | planned |
| VO-006 | FR-006, FR-007, SC-002 | Conditions C1 to C12 | Each condition gives a non-empty PNG from both picture sources, including the subgraphs, shapes and arrowheads that import drops or approximates | end-to-end | planned |
| VO-007 | SC-003 | Existing image export tests | Every existing image export test passes | end-to-end | planned |

### Verification exemptions

| Requirement | Reason | Alternative verification |
| --- | --- | --- |
| FR-008 | It asks for a record in a document, not for behaviour of the app | Reading the spec's Diagnosis results |

### Behaviour checklist

Behaviour items are in [tests/behaviour-checklist.md](tests/behaviour-checklist.md).
