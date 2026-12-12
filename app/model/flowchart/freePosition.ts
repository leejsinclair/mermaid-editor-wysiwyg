// Placement keeps nodes from overlapping at their drawn size, which grows with the label (nodeSize.ts). A box without a size is
// the nominal footprint, which is also what a file is checked against (checkDiagram), so every file saved before still opens.
import type { Position } from "../operations";

export const NODE_WIDTH = 160;
export const NODE_HEIGHT = 64;

/** The farthest a coordinate may be, so a complete footprint stays representable when overlaps are checked. */
export const MAX_X = Number.MAX_SAFE_INTEGER - NODE_WIDTH;
export const MAX_Y = Number.MAX_SAFE_INTEGER - NODE_HEIGHT;

/** A position the canvas can hold: both coordinates finite and within the bounds above (data-model.md, invariant 7). */
export function withinBounds(position: Position): boolean {
  return Number.isFinite(position.x) && Number.isFinite(position.y) && Math.abs(position.x) <= MAX_X && Math.abs(position.y) <= MAX_Y;
}

/** A node's top-left corner and, when known, its drawn size. */
export interface Box extends Position {
  readonly width?: number;
  readonly height?: number;
}

const widthOf = (box: Box): number => box.width ?? NODE_WIDTH;
const heightOf = (box: Box): number => box.height ?? NODE_HEIGHT;

/** Two boxes overlap when they share area; touching edges do not overlap. */
export function overlaps(a: Box, b: Box): boolean {
  const apart = (from: number, fromSize: number, to: number, toSize: number) => to >= from + fromSize || from >= to + toSize;
  return !apart(a.x, widthOf(a), b.x, widthOf(b)) && !apart(a.y, heightOf(a), b.y, heightOf(b));
}

function isFree(box: Box, others: readonly Box[]): boolean {
  return others.every((other) => !overlaps(box, other));
}

const ascending = (a: number, b: number) => a - b;

/** Clockwise angle from north, in [0, 2π): the fixed order in which equally near candidates are tried. */
function ringAngle(from: Position, to: Position): number {
  const angle = Math.atan2(to.x - from.x, from.y - to.y);
  return angle < 0 ? angle + 2 * Math.PI : angle;
}

/**
 * The free position nearest `requested` for a box of `size`, or `requested` itself when it is free. The nearest free point
 * always lies on a box edge or on the requested coordinate, so only those coordinates are tried. Equally near candidates
 * resolve in a fixed outward ring order: north first, then clockwise.
 */
export function nearestFreePosition(others: readonly Box[], requested: Position, size: { width: number; height: number } = { width: NODE_WIDTH, height: NODE_HEIGHT }): Position {
  const at = (position: Position): Box => ({ ...position, ...size });
  if (isFree(at(requested), others)) return requested;
  const xs = [requested.x, ...others.flatMap((other) => [other.x - size.width, other.x + widthOf(other)])].sort(ascending);
  const ys = [requested.y, ...others.flatMap((other) => [other.y - size.height, other.y + heightOf(other)])].sort(ascending);
  let best: Position | undefined;
  let bestDistance = Infinity;
  let bestAngle = Infinity;
  for (const x of xs) {
    for (const y of ys) {
      const candidate = { x, y };
      const distance = (x - requested.x) ** 2 + (y - requested.y) ** 2;
      if (distance > bestDistance || !withinBounds(candidate) || !isFree(at(candidate), others)) continue;
      const angle = ringAngle(requested, candidate);
      if (distance < bestDistance || angle < bestAngle) {
        best = candidate;
        bestDistance = distance;
        bestAngle = angle;
      }
    }
  }
  return best ?? requested;
}
