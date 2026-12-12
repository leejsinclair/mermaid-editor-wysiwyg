import { en } from "../../text/en";

// Pictures of a diagram as PNG, made in the browser with no library and no network: a drawing is serialised to SVG, drawn on a
// canvas at twice its size, and read back as a PNG. An HTML drawing (the flowchart canvas) goes into the SVG as a foreignObject.
// Every element's computed style is written onto the copy, so the picture keeps the colours of the CSS variables and classes.

const SCALE = 2;
const SVG_NS = "http://www.w3.org/2000/svg";

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Draws SVG markup of the given size on a canvas, over the background, and reads it back as a PNG. */
export async function rasterise(svg: string, width: number, height: number, background: string): Promise<Blob> {
  const image = new Image();
  image.decoding = "sync";
  const loaded = new Promise<void>((resolve, reject) => {
    image.onload = () => {
      resolve();
    };
    image.onerror = () => {
      reject(new Error(en.exportImage.notDrawn));
    };
  });
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await loaded;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width * SCALE));
  canvas.height = Math.max(1, Math.ceil(height * SCALE));
  const context = canvas.getContext("2d");
  if (!context) throw new Error(en.exportImage.noCanvas);
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error(en.exportImage.notDrawn));
    }, "image/png");
  });
}

/**
 * Whether reading as HTML kept the drawing whole. Outside a foreignObject, a tag such as `<br>` or `<span>` closes the svg early and
 * what follows lands after it; raw `<` in a style sheet becomes elements. Either would quietly change the picture.
 */
function readWhole(document_: Document, svg: SVGSVGElement): boolean {
  const outside = Array.from(document_.body.childNodes).some(
    (node) => node !== svg && (node.nodeType === Node.ELEMENT_NODE || (node.textContent ?? "").trim() !== ""),
  );
  return !outside && Array.from(svg.querySelectorAll("style")).every((style) => style.childElementCount === 0);
}

/**
 * Mermaid's own SVG as standalone XML at its natural size, from its viewBox: Mermaid sizes it to its container with a percentage.
 * Mermaid writes its drawing as HTML (a label's line break is `<br>`), which strict XML rejects, so it is read as HTML and written
 * back out as XML. A drawing that reading as HTML would change is refused rather than drawn in part.
 */
export function readMermaidSvg(markup: string): { readonly svg: string; readonly width: number; readonly height: number } {
  const document_ = new DOMParser().parseFromString(markup, "text/html");
  const svg = document_.querySelector("svg");
  if (!svg) throw new Error(en.exportImage.empty);
  if (!readWhole(document_, svg)) throw new Error(en.exportImage.notWhole);
  const [, , width = 0, height = 0] = (svg.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  if (!(width > 0 && height > 0)) throw new Error(en.exportImage.empty);
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  svg.removeAttribute("style");
  // The serialiser declares each element's namespace itself; a DOM that also keeps the written attribute (jsdom) doubles it.
  for (const element of [svg, ...Array.from(svg.querySelectorAll("[xmlns]"))]) element.removeAttribute("xmlns");
  return { svg: new XMLSerializer().serializeToString(svg), width, height };
}

/** A picture of Mermaid's own SVG at its natural size. */
export async function mermaidSvgToPng(markup: string, background: string): Promise<Blob> {
  const { svg, width, height } = readMermaidSvg(markup);
  return rasterise(svg, width, height, background);
}

/** Writes each element's computed style onto its copy, walking both trees together. */
function inlineStyles(source: Element, copy: Element): void {
  const computed = getComputedStyle(source);
  const style = (copy as HTMLElement | SVGElement).style;
  for (const name of Array.from(computed)) style.setProperty(name, computed.getPropertyValue(name), computed.getPropertyPriority(name));
  const children = Array.from(source.children);
  const copies = Array.from(copy.children);
  children.forEach((child, index) => {
    const twin = copies.at(index);
    if (twin) inlineStyles(child, twin);
  });
}

function styledCopy(element: Element, leaveOut: string): Element {
  const copy = element.cloneNode(true) as Element;
  inlineStyles(element, copy);
  if (leaveOut !== "") for (const unwanted of Array.from(copy.querySelectorAll(leaveOut))) unwanted.remove();
  return copy;
}

/** A picture of an SVG drawing at its own size (Sequence and C4 canvases), without what matches `leaveOut`. */
export function svgElementToPng(svg: SVGSVGElement, size: { readonly width: number; readonly height: number }, background: string, leaveOut = ""): Promise<Blob> {
  const copy = styledCopy(svg, leaveOut) as SVGSVGElement;
  copy.setAttribute("xmlns", SVG_NS);
  copy.setAttribute("width", String(size.width));
  copy.setAttribute("height", String(size.height));
  copy.style.width = `${String(size.width)}px`;
  copy.style.height = `${String(size.height)}px`;
  return rasterise(new XMLSerializer().serializeToString(copy), size.width, size.height, background);
}

/**
 * A picture of the part `area` of an HTML drawing whose content is placed by a CSS transform (React Flow's viewport): the
 * copy is moved so that `area` is at the top left, at its own size.
 */
export function htmlLayerToPng(layer: HTMLElement, area: Rect, background: string, leaveOut = ""): Promise<Blob> {
  const copy = styledCopy(layer, leaveOut) as HTMLElement;
  copy.style.transform = `translate(${String(-area.x)}px, ${String(-area.y)}px)`;
  copy.style.transformOrigin = "0 0";
  copy.style.position = "absolute";
  copy.style.left = "0";
  copy.style.top = "0";
  const frame = document.createElementNS("http://www.w3.org/1999/xhtml", "div");
  frame.setAttribute("style", `position:relative;overflow:hidden;width:${String(area.width)}px;height:${String(area.height)}px`);
  frame.append(copy);
  const markup = `<svg xmlns="${SVG_NS}" width="${String(area.width)}" height="${String(area.height)}"><foreignObject x="0" y="0" width="100%" height="100%">${new XMLSerializer().serializeToString(frame)}</foreignObject></svg>`;
  return rasterise(markup, area.width, area.height, background);
}

/** Offers a picture as a download. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * Puts a picture on the clipboard. The picture is handed over as a promise, so the clipboard is asked for while the click that
 * asked for it still counts as the user's (Safari needs that). Rejects where the browser has no way to copy a picture.
 */
export async function copyPng(picture: Promise<Blob>): Promise<void> {
  const clipboard = navigator.clipboard as Clipboard | undefined;
  if (!clipboard || typeof clipboard.write !== "function" || typeof ClipboardItem === "undefined") {
    throw new Error(en.exportImage.noClipboard);
  }
  await clipboard.write([new ClipboardItem({ "image/png": picture })]);
}
