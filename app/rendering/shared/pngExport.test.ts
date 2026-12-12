// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readMermaidSvg } from "./pngExport";

// Spec 010 (FR-001, FR-002, FR-003, FR-007): reading Mermaid's drawing, the first step of a PNG of the Mermaid drawing, on SVG that
// Mermaid drew in the browser from the png-export fixtures. The result must be well-formed standalone XML, because the browser
// draws it as an image, and must keep each line break and each escaped character. Copying the styled canvas and rasterising need
// a real browser's layout and canvas, so the e2e matrix (e2e/export-png-matrix.spec.ts) covers them.

const drawn = (name: string): string => readFileSync(join(import.meta.dirname, "__fixtures__", `${name}.svg`), "utf8");
const parse = (xml: string): Document => new DOMParser().parseFromString(xml, "image/svg+xml");

describe("reading Mermaid's drawing", () => {
  for (const name of ["c01-line-breaks", "c02-escaped-codes", "c12-reported"]) {
    it(`gives well-formed SVG with a size for ${name}`, () => {
      const { svg, width, height } = readMermaidSvg(drawn(name));
      expect(width).toBeGreaterThan(0);
      expect(height).toBeGreaterThan(0);
      const document_ = parse(svg);
      expect(document_.getElementsByTagName("parsererror")).toHaveLength(0);
      expect(document_.documentElement.getAttribute("width")).toBe(String(width));
    });
  }

  it("keeps each line break as a line break element", () => {
    const document_ = parse(readMermaidSvg(drawn("c01-line-breaks")).svg);
    const label = Array.from(document_.getElementsByTagName("p")).find((each) => each.textContent === "onetwo");
    expect(label?.getElementsByTagName("br")).toHaveLength(1);
    const doubled = Array.from(document_.getElementsByTagName("p")).find((each) => each.textContent === "fiveseven");
    expect(doubled?.getElementsByTagName("br")).toHaveLength(2);
  });

  it("shows escaped codes as the characters they stand for", () => {
    const text = parse(readMermaidSvg(drawn("c02-escaped-codes")).svg).documentElement.textContent;
    expect(text).toContain("call() and a:b");
    expect(text).toContain('hash # and "quoted"');
    expect(text).toContain("heart ♥ and a, b-c / d");
  });

  it("refuses a drawing with no size", () => {
    expect(() => readMermaidSvg('<svg xmlns="http://www.w3.org/2000/svg"></svg>')).toThrow("the drawing is empty");
  });

  // Read as HTML, a tag such as <br> in SVG text outside a foreignObject closes the svg early and what follows drops out of it.
  it("refuses a drawing that reading as HTML would cut short", () => {
    const markup = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><text>one<br>two</text><rect width="5" height="5"/></svg>';
    expect(() => readMermaidSvg(markup)).toThrow("the drawing could not be read whole");
  });

  // Browsers write the text of an SVG <style> escaped, and reading it as HTML decodes it back to the CSS it was.
  it("keeps the style sheet's text as it was written", () => {
    const markup = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><style>.a{font-family:"A&amp;B"} .q&gt;.r{fill:red} .u::after{content:"x&lt;y"}</style></svg>';
    const style = parse(readMermaidSvg(markup).svg).getElementsByTagName("style")[0];
    expect(style?.textContent).toBe('.a{font-family:"A&B"} .q>.r{fill:red} .u::after{content:"x<y"}');
  });

  it("refuses a style sheet that reading as HTML would turn into elements", () => {
    const markup = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><style>.u::after{content:"x<y z"}</style></svg>';
    expect(() => readMermaidSvg(markup)).toThrow("the drawing could not be read whole");
  });
});
