import { drawWithMermaid } from "../rendering/shared/MermaidPicture";
import { mermaidSvgToPng } from "../rendering/shared/pngExport";
import { en } from "../text/en";
import { fill } from "../text/fill";
import type { SourceStatus } from "./sourceCheck";

/**
 * A PNG of the diagram as Mermaid draws its generated source. A source still being checked, or one Mermaid rejects, is
 * refused with the reason, as copying it is (clipboard.ts).
 */
export async function mermaidPicture(source: string, status: SourceStatus, background: string, draw = drawWithMermaid): Promise<Blob> {
  if (status.kind === "checking") throw new Error(en.exportImage.checking);
  if (status.kind === "invalid") throw new Error(fill(en.exportImage.invalid, { reason: status.reason }));
  const drawn = await draw(source);
  if ("error" in drawn) throw new Error(drawn.error);
  return mermaidSvgToPng(drawn.svg, background);
}
