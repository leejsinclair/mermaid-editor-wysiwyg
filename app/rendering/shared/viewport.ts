import { useEffect, useImperativeHandle, useState, type RefObject, type Ref } from "react";
import { en } from "../../text/en";
import { svgElementToPng } from "./pngExport";

/** What a picture of the editor canvas leaves out: handles and the outlines that show hover and drop targets. */
export const NOT_IN_PICTURE = '[data-zone="connect"], [data-handle-dot], [data-target-ring], [data-hover-outline], .react-flow__handle';

/** Tells whoever shows the zoom (the status area) how large the drawing is shown, now and whenever it changes. */
export function useReportZoom(zoom: number, report: ((zoom: number) => void) | undefined): void {
  useEffect(() => {
    report?.(zoom);
  }, [zoom, report]);
}

/** What the toolbar may ask of a canvas: change how large the drawing is shown, or take a picture of it. Panning is done in the canvas itself. */
export interface ViewHandle {
  readonly zoomIn: () => void;
  readonly zoomOut: () => void;
  readonly fit: () => void;
  /** A PNG of the whole drawing at its own size, whatever the zoom, over the given background. */
  readonly picture: (background: string) => Promise<Blob>;
}

const ZOOM_STEP = 1.25;
export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 4;

const clamp = (zoom: number): number => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));

/**
 * The zoom of an SVG drawing that sits in a scrolling container (Sequence and C4): the drawing is shown at `zoom` times
 * its own size by a viewBox, and the container's scroll bars pan it. Fit shows the whole drawing, never larger than it is.
 */
export function useSvgViewport(handleRef: Ref<ViewHandle> | undefined, size: { readonly width: number; readonly height: number }, container: RefObject<HTMLElement | null>): { readonly zoom: number; readonly zoomTo: (zoom: number) => void } {
  const [zoom, setZoom] = useState(1);
  useImperativeHandle(handleRef, () => ({
    zoomIn: () => {
      setZoom((current) => clamp(current * ZOOM_STEP));
    },
    zoomOut: () => {
      setZoom((current) => clamp(current / ZOOM_STEP));
    },
    fit: () => {
      const box = container.current;
      if (!box) return;
      setZoom(clamp(Math.min(1, box.clientWidth / size.width, box.clientHeight / size.height)));
      box.scrollTo(0, 0);
    },
    picture: (background) => {
      const svg = container.current?.querySelector(":scope > svg");
      return svg instanceof SVGSVGElement ? svgElementToPng(svg, size, background, NOT_IN_PICTURE) : Promise.reject(new Error(en.exportImage.empty));
    },
  }));
  return { zoom, zoomTo: (next) => { setZoom(clamp(next)); } };
}
