import type { FlowchartShape, Node } from "../types";
import { NODE_HEIGHT, NODE_WIDTH } from "./freePosition";

// The drawn size of a flowchart node grows with its label, so the label is never cut off. The text is measured by an estimate
// from character classes rather than by the browser, so the model (placement), the import layout and the canvas all agree, and
// tests need no DOM. The estimate leans wide, so the browser's own wrapping never needs more lines than were allowed for.

export const LABEL_FONT_SIZE = 13;
export const LABEL_LINE_HEIGHT = 18;
/** The widest a line of label text gets before it wraps; past this the node grows taller instead of wider. */
export const MAX_TEXT_WIDTH = 240;
const STEP = 8;

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface NodeMetrics extends Size {
  /** The box the label is laid out in: its lines wrap at this width. */
  readonly text: Size;
}

const NARROW = new Set("iljtf.,:;'|!()[]{} ");
const WIDE = new Set("MWmw@%");

/** One character's width in em; uppercase and wide letters are allowed for generously. */
function charEm(char: string): number {
  const code = char.codePointAt(0) ?? 0;
  if (code >= 0x2e80) return 1.05;
  if (NARROW.has(char)) return 0.34;
  if (WIDE.has(char)) return 0.9;
  if (char >= "A" && char <= "Z") return 0.7;
  return 0.58;
}

export function textWidth(text: string): number {
  let em = 0;
  for (const char of text) em += charEm(char);
  return em * LABEL_FONT_SIZE;
}

/** Breaks one paragraph into lines no wider than `max`, at spaces where possible and anywhere in a word that is too long. */
function wrap(paragraph: string, max: number): number[] {
  const widths: number[] = [];
  let line = 0;
  const space = textWidth(" ");
  for (const word of paragraph.split(" ")) {
    let rest = textWidth(word);
    const gap = line === 0 ? 0 : space;
    if (line + gap + rest <= max) {
      line += gap + rest;
      continue;
    }
    if (line > 0) widths.push(line);
    while (rest > max) {
      widths.push(max);
      rest -= max;
    }
    line = rest;
  }
  widths.push(line);
  return widths;
}

/** The size of a label's text: its widest line, and its lines one above another. */
export function measureLabel(label: string): Size {
  const lines = label.split("\n").flatMap((paragraph) => wrap(paragraph, MAX_TEXT_WIDTH));
  return { width: Math.ceil(Math.max(0, ...lines)), height: lines.length * LABEL_LINE_HEIGHT };
}

const up = (value: number): number => Math.ceil(value / STEP) * STEP;

/** Room each shape needs around its text: across, then down. */
const PADDING = new Map<FlowchartShape, readonly [number, number]>([
  ["rectangle", [14, 10]],
  ["rounded", [16, 10]],
  ["stadium", [26, 10]],
  ["parallelogram", [32, 10]],
  ["cylinder", [14, 22]],
  ["subroutine", [22, 10]],
  ["hexagon", [30, 10]],
]);

/** The node's outer size for its shape and label: never smaller than the nominal footprint. */
export function nodeMetrics(node: Pick<Node, "shape" | "label">): NodeMetrics {
  const text = measureLabel(node.label);
  let width: number;
  let height: number;
  if (node.shape === "diamond") {
    // Text of w × h fits a diamond of W × H when w/W + h/H ≤ 1: the height is set first, then the width that makes it fit.
    // It grows taller until it is no flatter than the nominal footprint, so a long label doesn't make a sliver.
    height = Math.max(NODE_HEIGHT, up(text.height * 2.2 + 8));
    width = text.width / (1 - text.height / height) + 16;
    while (up(width) > height * (NODE_WIDTH / NODE_HEIGHT)) {
      height += STEP;
      width = Math.max(NODE_WIDTH, text.width / (1 - text.height / height) + 16);
    }
  } else if (node.shape === "circle") {
    // Text fits an ellipse of W × H when (w/W)² + (h/H)² ≤ 1, which √2 times its size in each direction always meets.
    width = text.width * Math.SQRT2 + 12;
    height = text.height * Math.SQRT2 + 12;
  } else {
    const [across, down] = PADDING.get(node.shape) ?? [16, 10];
    width = text.width + 2 * across;
    height = text.height + 2 * down;
  }
  return { width: Math.max(NODE_WIDTH, up(width)), height: Math.max(NODE_HEIGHT, up(height)), text };
}

export function nodeSize(node: Pick<Node, "shape" | "label">): Size {
  const { width, height } = nodeMetrics(node);
  return { width, height };
}
