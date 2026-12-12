# Behaviour Checklist: 010-png-export-fix

**Specification**: [spec.md](../spec.md) | **Verification Plan**: [plan.md](../plan.md#verification-plan) | **Tasks**: [tasks.md](../tasks.md)

## US1-AS1

> **Given** the reported diagram is open, **When** the user saves it as PNG, **Then** a PNG file is saved and no error is shown.

- **BI-001** Expresses: FR-001, SC-001, US1-AS1. Verified by: VO-001.
  - **Given** the reported diagram is open
  - **When** the user saves it as PNG, from either picture source
  - **Then** a PNG file is saved
  - **And** no error is shown

## US1-AS2

> **Given** the reported diagram is open, **When** the user copies it as PNG, **Then** the clipboard holds a PNG and no error is shown.

- **BI-002** Expresses: FR-005, US1-AS2. Verified by: VO-002.
  - **Given** the reported diagram is open
  - **When** the user copies it as PNG, from either picture source
  - **Then** the clipboard holds a PNG
  - **And** no error is shown

## US1-AS3

> **Given** a flowchart whose labels contain line breaks, **When** it is exported, **Then** each label shows its text across the same lines as on screen.

- **BI-003** Expresses: FR-002, US1-AS3. Verified by: VO-003.
  - **Given** a flowchart whose labels contain line breaks
  - **When** it is exported
  - **Then** each label shows its text across the same lines as on screen

## US1-AS4

> **Given** a flowchart whose labels contain escaped characters (`#40;`, `#41;`, `#44;`, `#45;`, `#47;`, `#58;`), **When** it is exported, **Then** the picture shows the real characters `( ) , - / :`.

- **BI-004** Expresses: FR-003, US1-AS4. Verified by: VO-004.
  - **Given** a flowchart whose labels contain the escaped characters #40; #41; #44; #45; #47; #58;
  - **When** it is exported
  - **Then** the picture shows the real characters ( ) , - / :

## Other behaviours

- **BI-005** Expresses: FR-004. Verified by: VO-005.
  - **Given** a picture that cannot be made
  - **When** the user saves or copies it
  - **Then** an error message says so
  - **And** the app stays usable

- **BI-006** Expresses: FR-006, FR-007, SC-002. Verified by: VO-006.
  - **Given** a flowchart with any one of the conditions C1 to C12
  - **When** it is exported from either picture source
  - **Then** a non-empty PNG comes back

- **BI-007** Expresses: SC-003. Verified by: VO-007.
  - **Given** the image export tests that existed before the change
  - **When** they are run
  - **Then** every one passes

- **BI-008** Expresses: FR-008. Verified by: exemption FR-008.
  - **Given** the first run of the condition tests, before any fix
  - **When** the specification is read
  - **Then** each condition's pass or fail per source, and the error shown, are recorded under Diagnosis results
