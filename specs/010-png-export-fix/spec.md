# PNG export fails for some flowcharts

**Created**: 2026-12-12

**Status**: Draft

**Grilled on**: 2026-12-12

## User Scenarios & Testing

### User Story 1 - Export any valid flowchart as PNG (Priority: P1)

A user builds or imports a flowchart that Mermaid draws without complaint, opens the image export and asks for a PNG. Today some of these diagrams fail with an error instead of a picture. The reported diagram uses multi-line labels (`<br/>`), escaped characters such as `#40;` and `#58;`, a decision node, dotted links and labelled links. After this change, every flowchart that Mermaid draws exports as a PNG that matches what is on screen.

**Why this priority**: export is the main way a diagram leaves the app, and a silent failure on ordinary diagrams breaks it.

**Independent Test**: import the reported diagram, export it as PNG, and get a non-empty image file with no error.

**Acceptance Scenarios**:

1. **Given** the reported diagram is open, **When** the user saves it as PNG, **Then** a PNG file is saved and no error is shown.
2. **Given** the reported diagram is open, **When** the user copies it as PNG, **Then** the clipboard holds a PNG and no error is shown.
3. **Given** a flowchart whose labels contain line breaks, **When** it is exported, **Then** each label shows its text across the same lines as on screen.
4. **Given** a flowchart whose labels contain escaped characters (`#40;`, `#41;`, `#44;`, `#45;`, `#47;`, `#58;`), **When** it is exported, **Then** the picture shows the real characters `( ) , - / :`.

### Edge Cases

- A label with several line breaks in a row, or a break at the start or end.
- A label that holds characters with special meaning in markup, such as `&`, `<` and `"`.
- A diagram large enough that the picture, at twice its size, nears the browser's canvas limit. The export then shows a clear error and does not hang.
- A diagram Mermaid rejects, or one still being checked, keeps today's refusal message.

### Candidate causes

The report says "a number of diagrams" fail, and the cause has not been seen yet. Each condition below is reproduced on its own, as a small diagram that has only that feature. Each one is exported from both picture sources, by both save and copy, before any fix is written. Every condition that fails is fixed. Every condition that passes keeps its test, so it cannot break later.

| # | Condition | Why it might break export |
|---|---|---|
| C1 | Line breaks in labels (`<br/>`, `<br>`, several in a row, at the start or end) | Mermaid writes them as HTML, and the picture is read back as strict XML |
| C2 | Escaped character codes (`#40;`, `#58;`, `#35;`, `#quot;`, `#9829;`) | They may come out as named HTML entities, such as `&nbsp;`, which strict XML rejects |
| C3 | Markup characters typed in labels (`&`, `<`, `>`, `"`, `'`) | They may be written out unescaped into the picture |
| C4 | Characters outside plain English: accents, CJK, right-to-left text, emoji | The picture's text encoding may break for some characters |
| C5 | Labels with Markdown formatting (bold, italic) | Mermaid writes extra HTML elements |
| C6 | Every node shape, including decision, round, circle and cylinder | Some shapes may draw markup that fails |
| C7 | Every link kind: solid, dotted, thick, labelled, with and without arrowheads | Link labels and arrowhead references may not survive the copy |
| C8 | Subgraphs, empty and nested | Nested groups add HTML boxes inside the drawing |
| C9 | A large diagram: many nodes, long labels and a tall top-down layout | The picture may pass the browser's canvas or memory limits, so no PNG comes back |
| C10 | Export straight after an import or an edit, while the source is still being checked | The export is refused as "still being checked", which a user sees as a failure |
| C11 | Long labels that the editor fits by wrapping (added in the last release) | Fitted labels may produce markup the picture copy cannot draw |
| C12 | The reported diagram, exactly as given | Real-world mix of C1, C2, C6, C7 and C9 |

### Diagnosis first

- **Before any fix**, the first test run records which conditions fail, from which source and by which action, and the error each one shows. That record goes in the spec under Diagnosis results.
- A fix is written only for a cause that a test has shown failing.

## Requirements

### Functional Requirements

- **FR-001**: Exporting a flowchart that Mermaid draws without error MUST produce a PNG and MUST NOT show an error, whatever its labels contain.
- **FR-002**: A label's line breaks MUST show in the PNG as separate lines, as they do on screen.
- **FR-003**: Escaped characters in labels MUST show in the PNG as the characters they stand for.
- **FR-004**: When a picture cannot be made, the user MUST see an error message that says so, and the app MUST stay usable.
- **FR-005**: Save and copy MUST behave the same for the same diagram.
- **FR-006**: FR-001 to FR-005 MUST hold for both picture sources the export offers: the Mermaid drawing and the editor canvas.
- **FR-007**: Each condition C1 to C12 under Candidate causes MUST have its own automated test that exports a diagram with that condition from both picture sources and checks that a non-empty PNG comes back.
- **FR-008**: The results of the first run of those tests, before any fix, MUST be recorded in the spec under Diagnosis results: each condition, pass or fail per source, and the error shown.

### Key Entities

- **Diagram picture** *(existing)*: the PNG made from Mermaid's drawing of the generated source.

## Success Criteria

### Measurable Outcomes

- **SC-001**: The reported diagram exports as a PNG from both picture sources on desktop Chromium, with no error. Pass or fail.
- **SC-002**: All 12 candidate conditions export a non-empty PNG from both picture sources: 24 of 24 checks pass.
- **SC-003**: Every existing image export test still passes.

## Non-goals

- New export formats, such as SVG or PDF.
- Changing the picture's scale, background or styling.
- Export of non-flowchart diagram types, unless the same fix covers them anyway.

## Change-level rules

- No new dependency.
- Keep how save and copy are offered, and keep the export dialog's wording.

## Verification plan

1. Write one test per candidate condition (C1 to C12), each exporting from both picture sources.
2. Run them before any fix, and record which fail and why under Diagnosis results.
3. Fix each cause shown failing, one at a time, and rerun the whole set after each fix.
4. See every condition pass, along with the existing export tests.
5. By hand, export the reported diagram from both sources, open the PNGs and check the labels read correctly.

## Assumptions

- No single cause is assumed. Line breaks in labels (C1) are one suspect among twelve, and the diagnosis run decides.
- The user saw an error message. Its exact text was not given, so the diagnosis run records the message for each condition.
- Tests run on desktop Chromium, as the existing export tests do. A condition that only fails in another browser is out of reach of this suite.

## Verbatim Constraints

The reported diagram, used as the test fixture exactly as given:

```mermaid
flowchart TD
  n1["captureFrame#40;#41;"]
  n2["Clone each iframe and frame document<br/>#40;cloneIFrames #47; cloneFrames#41;"]
  n3["For each same#45;origin iframe#58;<br/>run processShadowRootsInContext on the iframe document"]
  n4["updateHowndProperties#40;document#41;<br/>clone the page and stamp every light#45;DOM element<br/>with data#45;hownd#45;rawlocationid and data#45;hownd#45;visible"]
  n5["processFrameContent#40;#41;<br/>put the iframe clones into the page clone"]
  n6["processShadowRoots#40;#41;<br/>run processShadowRootsInContext on the main document"]
  n7["applyInMemoryCSS#40;#41;<br/>page#45;level adopted style sheets"]
  n8["compressHTML#40;#41; and extractWrappers#40;#41;"]
  n9["Frame sent to main process"]
  n10["findShadowHosts#40;realDoc#44; outermostOnly#41;<br/>shadowWalk.ts"]
  n11["Map every clone by its<br/>data#45;hownd#45;rawlocationid"]
  n12{"Clone found for<br/>this outermost host?"}
  n13["Log WARN and skip"]
  n14["composeHost#40;realHost#44; cloneHost#44; depth 0#41;<br/>see diagram 2"]
  n15["ShadowContext"]
  n1 --> n2
  n2 --> n3
  n1 --> n4
  n3 --> n5
  n4 --> n5
  n5 --> n6
  n6 --> n7
  n7 --> n8
  n8 --> n9
  n10 --> n11
  n11 --> n12
  n12 -->|"No#58; host came or went"| n13
  n12 -->|"Yes"| n14
  n6 -.->|"main document"| n15
  n3 -.->|"each iframe document"| n15
```

## Approach

- **Fixtures.** One small Mermaid diagram per candidate condition (C1 to C12), kept as files next to the end-to-end tests. C12 is the reported diagram exactly as given.
- **Matrix test.** One end-to-end test file loops over every fixture × both picture sources (Mermaid drawing, editor canvas) × both actions (save, copy). Each case imports the fixture, waits for the source to show as valid, exports, and checks a PNG with a sane width and height comes back. If it fails, the case reports the error message shown. C10 skips the wait on purpose, to show what an early export does.
- **Unit checks** of the picture-making steps in `app/rendering/shared/pngExport.ts`: reading Mermaid's drawing, copying the styled canvas, and drawing onto a canvas. Each check uses the drawings the fixtures produce, so a failure points at one step.
- **Diagnosis run.** Run the matrix before touching the export code, and write the pass/fail grid and error messages into this spec under Diagnosis results.
- **Fixes.** One task per cause shown failing. The fix is most likely in `app/rendering/shared/pngExport.ts`, with `app/editor/picture.ts` and `app/editor/Editor.tsx` for C10. Rerun the whole matrix after each fix.
- No new dependencies.

## Diagnosis results

First run on 2026-12-12, desktop Chromium, before any change to how pictures are made. 48 matrix cases (12 conditions × 2 sources × save and copy): 44 pass, 4 fail.

| # | Mermaid drawing, save | Mermaid drawing, copy | Editor canvas, save | Editor canvas, copy |
|---|---|---|---|---|
| C1 | Fail | Fail | Pass | Pass |
| C2 | Pass | Pass | Pass | Pass |
| C3 | Pass | Pass | Pass | Pass |
| C4 | Pass | Pass | Pass | Pass |
| C5 | Pass | Pass | Pass | Pass |
| C6 | Pass | Pass | Pass | Pass |
| C7 | Pass | Pass | Pass | Pass |
| C8 | Pass | Pass | Pass | Pass |
| C9 | Pass | Pass | Pass | Pass |
| C10 | Pass | Pass | Pass | Pass |
| C11 | Pass | Pass | Pass | Pass |
| C12 | Fail | Fail | Pass | Pass |

- **Error shown**: save shows "The picture could not be made (the drawing is empty)." Copy shows "The picture could not be copied (the drawing is empty). Use Save PNG instead."
- **Cause**: Mermaid returns its drawing as HTML text, so a line break in a label comes out as `<br>` with no closing slash. The export read that text as strict XML, which rejects `<br>`. The parser returned an error document with no size, which the export reported as an empty drawing. C12 fails for the same reason: it has `<br/>` in its labels.
- **Unit checks** of reading Mermaid's drawing fail for the C1 and C12 drawings and pass for C2.
- **Line breaks in the picture (C1)**: the editor canvas shows three lines for a label with two breaks. The Mermaid drawing gives no picture.
- **Escaped codes (C2)**: both sources give exactly the picture that the typed characters give.
- **Forced failure (FR-004)**: the error message shows and the app stays usable.
- **What the matrix reaches for C6, C7 and C8**: the matrix imports each fixture into the editor before exporting it, and import drops or approximates what the editor cannot hold. C8 loses its subgraphs (the nodes are kept). In C6, double circle becomes a circle; flag, trapezoid and inverted trapezoid become rectangles; back parallelogram becomes a parallelogram. In C7, circle (`--o`) and cross (`--x`) arrowheads become plain line endings. So the C6 to C8 passes above cover only what remains after import. Reading Mermaid's drawing of the original C6, C7 and C8 source, with subgraphs, every shape and every arrowhead, is covered by unit checks on drawings Mermaid made in the browser (`app/rendering/shared/pngExport.test.ts`). The checks confirm that every element and marker reference survives.
