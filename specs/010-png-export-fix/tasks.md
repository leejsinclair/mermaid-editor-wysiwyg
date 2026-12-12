# Tasks: PNG export fails for some flowcharts

## Phase 1: Reproduce (no export code changes)

- [x] **T001** [P] Add one fixture diagram per candidate condition C1 to C12, with C12 the reported diagram verbatim + e2e/fixtures/png-export/
- [x] **T002** Add the matrix end-to-end test: every fixture × Mermaid drawing and editor canvas × save and copy, each checking a PNG with sane size comes back and reporting the error shown on failure (FR-001, FR-005, FR-006, FR-007) + e2e/export-png-matrix.spec.ts
- [x] **T003** [P] Add unit checks for each picture-making step (reading Mermaid's drawing, copying the styled canvas, rasterising) fed with drawings from the fixtures (FR-001, FR-007) + app/rendering/shared/pngExport.test.ts
- [x] **T004** [P] Add checks that line breaks come out as separate lines (C1) and escaped codes as real characters (C2) in the exported picture (FR-002, FR-003) + e2e/export-png-matrix.spec.ts
- [x] **T005** [P] Add a check that a picture that cannot be made (forced, such as an oversized canvas) shows the error message and leaves the app usable (FR-004) + e2e/export-png-matrix.spec.ts

## Phase 2: Diagnose

- [x] **T006** Run the matrix and unit checks before any fix, and record the pass/fail grid per condition, source and action, with each error message, under Diagnosis results (FR-008) + specs/010-png-export-fix/spec.md

## Phase 3: Fix what failed

- [x] **T007** For each cause T006 shows failing, add a fix task here naming the condition, the cause and the file. Fix them one at a time and rerun the whole matrix after each + app/rendering/shared/pngExport.ts
  - Fix 1 (C1, C12, Mermaid drawing only): Mermaid writes labels as HTML (`<br>` unclosed), and `mermaidSvgToPng` read it as strict XML, which failed as "the drawing is empty". `readMermaidSvg` now reads it as HTML and writes it back as XML + app/rendering/shared/pngExport.ts
  - Fix 2 (code review): reading as HTML could quietly change a drawing. A tag such as `<br>` in SVG text closes the svg early, and raw `<` in a style sheet becomes elements. `readMermaidSvg` now refuses such a drawing with "the drawing could not be read whole" instead of drawing part of it. Browsers write a style sheet's text escaped, and reading it as HTML decodes it back to the same CSS (unit check added) + app/rendering/shared/pngExport.ts
  - Coverage gap (PR review): import drops subgraphs and approximates some shapes and arrowheads, so the matrix never exported them for C6 to C8. Added Mermaid drawings of the original C6, C7 and C8 source as unit fixtures, with checks that every element, shape label, arrowhead marker and subgraph survives reading. Spec Diagnosis results now states what the matrix reaches + app/rendering/shared/pngExport.test.ts
- [x] **T008** Run the full unit, end-to-end and lint suites through `tdd_check.py run`, and confirm 24 of 24 matrix checks pass (SC-001, SC-002, SC-003) + (none)
