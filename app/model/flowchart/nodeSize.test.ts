import { describe, expect, it } from "vitest";
import type { FlowchartDiagram } from "../types";
import { addNode, moveNode, setLabel } from "./apply";
import { FLOWCHART_SHAPES } from "./catalogue";
import { NODE_HEIGHT, NODE_WIDTH, overlaps } from "./freePosition";
import { LABEL_LINE_HEIGHT, MAX_TEXT_WIDTH, measureLabel, nodeMetrics, nodeSize } from "./nodeSize";

// A node grows to fit its label: wider up to a cap, then taller, and never smaller than the nominal footprint.

const LONG = "Validate the customer's shipping address against the postal service records before dispatch";

describe("nodeSize", () => {
  it.each(FLOWCHART_SHAPES.map((entry) => [entry.shape, entry.name] as const))("keeps the nominal footprint for a new %s with its default label", (shape, name) => {
    expect(nodeSize({ shape, label: name })).toEqual({ width: NODE_WIDTH, height: NODE_HEIGHT });
  });

  it("widens for a line too long for the footprint, without wrapping it", () => {
    const label = "Check stock levels";
    expect(measureLabel(label).height).toBe(LABEL_LINE_HEIGHT);
    expect(nodeSize({ shape: "rectangle", label: `${label} now` }).width).toBeGreaterThan(NODE_WIDTH);
  });

  it("wraps a long label at the width cap and grows taller to hold every line", () => {
    const text = measureLabel(LONG);
    expect(text.width).toBeLessThanOrEqual(MAX_TEXT_WIDTH);
    expect(text.height).toBeGreaterThan(LABEL_LINE_HEIGHT);
    const size = nodeMetrics({ shape: "rectangle", label: LONG });
    expect(size.width).toBeGreaterThanOrEqual(text.width);
    expect(size.height).toBeGreaterThanOrEqual(text.height);
  });

  it("gives each line of a label on several lines its own row, and breaks a word too long for one line", () => {
    expect(measureLabel("a\nb\nc").height).toBe(3 * LABEL_LINE_HEIGHT);
    expect(measureLabel("x".repeat(200)).width).toBeLessThanOrEqual(MAX_TEXT_WIDTH);
    expect(measureLabel("x".repeat(200)).height).toBeGreaterThan(LABEL_LINE_HEIGHT);
  });

  it("makes a diamond and a circle large enough that the text box fits inside the outline", () => {
    const diamond = nodeMetrics({ shape: "diamond", label: LONG });
    expect(diamond.text.width / diamond.width + diamond.text.height / diamond.height).toBeLessThanOrEqual(1);
    const circle = nodeMetrics({ shape: "circle", label: LONG });
    expect((circle.text.width / circle.width) ** 2 + (circle.text.height / circle.height) ** 2).toBeLessThanOrEqual(1);
  });

  it("grows a diamond taller rather than flatter than its nominal proportions", () => {
    const diamond = nodeMetrics({ shape: "diamond", label: "Notify the warehouse team" });
    expect(diamond.width / diamond.height).toBeLessThanOrEqual(2.5);
    expect(diamond.text.width / diamond.width + diamond.text.height / diamond.height).toBeLessThanOrEqual(1);
  });
});

describe("placement at the drawn size", () => {
  const empty: FlowchartDiagram = { id: "d", name: "n", type: "flowchart", nextId: 1, changedAt: "", content: { nodes: [], connections: [] } };

  it("keeps a node dropped beside a grown node clear of all of it", () => {
    let diagram = addNode(empty, "rectangle", { x: 0, y: 0 });
    diagram = setLabel(diagram, 1, "label", LONG);
    diagram = addNode(diagram, "rectangle", { x: NODE_WIDTH, y: 0 });
    const [wide, added] = diagram.content.nodes;
    if (!wide || !added) throw new Error("two nodes expected");
    expect(overlaps({ ...wide, ...nodeSize(wide) }, { ...added, ...nodeSize(added) })).toBe(false);
  });

  it("keeps a grown node moved onto another clear of it", () => {
    let diagram = addNode(empty, "rectangle", { x: 0, y: 0 });
    diagram = addNode(diagram, "rectangle", { x: 400, y: 0 });
    diagram = setLabel(diagram, 2, "label", LONG);
    diagram = moveNode(diagram, 2, { x: 100, y: 10 });
    const [fixed, moved] = diagram.content.nodes;
    if (!fixed || !moved) throw new Error("two nodes expected");
    expect(overlaps({ ...fixed, ...nodeSize(fixed) }, { ...moved, ...nodeSize(moved) })).toBe(false);
  });
});
