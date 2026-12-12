import { Handle, Position, useStore, type Node as FlowNode, type NodeProps } from "@xyflow/react";
import { createContext, useContext, useState, type CSSProperties, type ReactNode } from "react";
import { LABEL_FONT_SIZE, LABEL_LINE_HEIGHT, nodeMetrics } from "../../model/flowchart/nodeSize";
import type { FlowchartShape, Node } from "../../model/types";
import { en } from "../../text/en";
import { fill } from "../../text/fill";
import { handlesFit } from "../shared/interaction";
import { HANDLE_DOT, HANDLE_HIT } from "../shared/handleSize";
import type { Side } from "./sides";
import { InlineLabelEditor, type InlineEdit } from "../shared/InlineLabelEditor";

/** The node, and its label being edited in place when it is the one open for editing. */
export type ShapeFlowNode = FlowNode<{ node: Node; name: string; edit?: InlineEdit }, "shape">;

/** The ends a line being drawn may be dropped on: none while no line is drawn. */
export const DropTargets = createContext<ReadonlySet<number> | null>(null);

/**
 * The sides of each node that the end handles of the selected connection sit on. It is shared through a context rather than
 * kept in the nodes: a node changed in any way is measured again, and its connections vanish for a frame.
 */
export const CoveredSides = createContext<ReadonlyMap<number, readonly Side[]>>(new Map());

const SIDES: readonly (readonly [Side, Position])[] = [
  ["top", Position.Top],
  ["right", Position.Right],
  ["bottom", Position.Bottom],
  ["left", Position.Left],
];

const SIDE_NAMES = new Map<Side, string>([
  ["top", "Top"],
  ["right", "Right"],
  ["bottom", "Bottom"],
  ["left", "Left"],
]);

const INSET = 2;
const n = (value: number): string => String(value);

/** Each shape's outline, drawn to the node's size: the corners, slants and caps keep their size as the node grows. */
function outline(shape: FlowchartShape, W: number, H: number): ReactNode {
  const w = W - 2 * INSET;
  const h = H - 2 * INSET;
  switch (shape) {
    case "rectangle":
      return <rect x={INSET} y={INSET} width={w} height={h} />;
    case "rounded":
      return <rect x={INSET} y={INSET} width={w} height={h} rx="12" />;
    case "stadium":
      return <rect x={INSET} y={INSET} width={w} height={h} rx={Math.min(h, w) / 2} />;
    case "diamond":
      return <polygon points={`${n(W / 2)},${n(INSET)} ${n(W - INSET)},${n(H / 2)} ${n(W / 2)},${n(H - INSET)} ${n(INSET)},${n(H / 2)}`} />;
    case "circle":
      return <ellipse cx={W / 2} cy={H / 2} rx={W / 2 - INSET} ry={H / 2 - INSET} />;
    case "parallelogram":
      return <polygon points={`28,${n(INSET)} ${n(W - INSET)},${n(INSET)} ${n(W - 28)},${n(H - INSET)} ${n(INSET)},${n(H - INSET)}`} />;
    case "cylinder":
      return <path d={`M${n(INSET)} 12a${n(w / 2)} 10 0 0 1 ${n(w)} 0v${n(H - 24)}a${n(w / 2)} 10 0 0 1-${n(w)} 0zM${n(INSET)} 12a${n(w / 2)} 10 0 0 0 ${n(w)} 0`} />;
    case "subroutine":
      return (
        <g>
          <rect x={INSET} y={INSET} width={w} height={h} />
          <path d={`M14 ${n(INSET)}v${n(h)}M${n(W - 14)} ${n(INSET)}v${n(h)}`} />
        </g>
      );
    case "hexagon":
      return <polygon points={`24,${n(INSET)} ${n(W - 24)},${n(INSET)} ${n(W - INSET)},${n(H / 2)} ${n(W - 24)},${n(H - INSET)} 24,${n(H - INSET)} ${n(INSET)},${n(H / 2)}`} />;
  }
}

/** A node drawn at the size its label needs (nodeSize.ts); its label is React text, never markup (DC-04). */
export function ShapeNode({ data, selected }: Readonly<NodeProps<ShapeFlowNode>>) {
  const covered = useContext(CoveredSides).get(data.node.id);
  const { width: W, height: H, text } = nodeMetrics(data.node);
  const zoom = useStore((state) => state.transform[2]);
  const [hovered, setHovered] = useState(false);
  const targets = useContext(DropTargets);
  let target: "valid" | "drop" | undefined;
  if (targets?.has(data.node.id)) target = hovered ? "drop" : "valid";
  // A handle is 28 px to hit and 16 px to see however far the drawing is zoomed, and a node too small to hold them shows none.
  const fits = handlesFit({ width: W, height: H }, zoom);
  const hit = HANDLE_HIT / zoom;
  return (
    <div
      data-zone="body"
      {...(target && { "data-target": target })}
      style={{ position: "relative", width: W, height: H }}
      onPointerEnter={() => {
        setHovered(true);
      }}
      onPointerLeave={() => {
        setHovered(false);
      }}
    >
      <div data-target-ring style={{ position: "absolute", inset: -7, borderRadius: 6 }} />
      <div data-hover-outline style={{ position: "absolute", inset: -4, border: "1px dashed currentColor", borderRadius: 4 }} />
      <svg width={W} height={H} aria-hidden="true" focusable="false" fill="var(--node-fill)" stroke={selected ? "var(--selection)" : "currentColor"} strokeWidth={selected ? 4 : 2} style={{ position: "absolute", inset: 0 }}>
        {outline(data.node.shape, W, H)}
      </svg>
      <div
        data-testid="node-label"
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: LABEL_FONT_SIZE,
          lineHeight: `${n(LABEL_LINE_HEIGHT)}px`,
          textAlign: "center",
          whiteSpace: "pre-wrap",
          // The editor may be taller than the node while a long label is typed.
          overflow: data.edit ? "visible" : "hidden",
          overflowWrap: "anywhere",
        }}
      >
        {data.edit ? (
          <div style={{ width: Math.max(text.width, W - 48) }}>
            <InlineLabelEditor name={data.name} edit={data.edit} />
          </div>
        ) : (
          // The text box is as wide as the label's longest line was measured, so it wraps where the node's size allowed for.
          <span style={{ width: text.width + 2, maxWidth: "100%" }}>{data.node.label}</span>
        )}
      </div>
      {SIDES.map(([side, position]) => (
        // Every handle both starts and receives a line (loose connection mode), so they are all of the one type. React Flow's
        // own handle is a point on the edge of the node, where a connection ends; the 28 px square to hit and the dot to see
        // are drawn around it. The handles stay in the node when it is too small to show them: connections are drawn to them
        // all the same.
        <Handle key={side} id={side} type="source" position={position} style={{ width: 1, height: 1, minWidth: 0, minHeight: 0, border: "none", background: "transparent" }}>
          <span
            className="shape-handle"
            role="img"
            aria-label={fill(en.canvasHelp.handle, { side: SIDE_NAMES.get(side) ?? side })}
            data-side={side}
            data-covered={covered?.includes(side) === true}
            data-visible={hovered || selected}
            {...(fits && { "data-zone": "connect" })}
            style={{ width: hit, height: hit, "--handle-dot": `${String(HANDLE_DOT / zoom)}px`, ...(!fits && { visibility: "hidden", pointerEvents: "none" }) } as CSSProperties}
          />
        </Handle>
      ))}
    </div>
  );
}
