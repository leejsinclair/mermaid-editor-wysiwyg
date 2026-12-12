// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readMermaidSvg } from "./pngExport";

// Spec 010 (FR-001, FR-002, FR-003, FR-007): reading Mermaid's drawing, the first step of a PNG of the Mermaid drawing, on SVG that
// Mermaid drew in the browser from the png-export fixtures. C6, C7 and C8 are drawn from the fixture source itself: importing it into
// the editor drops subgraphs and approximates some shapes and arrowheads, so the e2e matrix never exports those. The result must
// be well-formed standalone XML, because the browser draws it as an image, and must keep each line break and each escaped character. Copying the styled canvas and rasterising need
// a real browser's layout and canvas, so the e2e matrix (e2e/export-png-matrix.spec.ts) covers them.

const drawn = (name: string): string => readFileSync(join(import.meta.dirname, "__fixtures__", `${name}.svg`), "utf8");
const parse = (xml: string): Document => new DOMParser().parseFromString(xml, "image/svg+xml");

// Element names are counted without case: jsdom's HTML parser predates feDropShadow and gives it in lower case, where Chromium and
// Firefox give it as written.
const tally = (names: readonly string[]): Map<string, number> => {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name.toLowerCase(), (counts.get(name.toLowerCase()) ?? 0) + 1);
  return counts;
};

/** How many of each element the markup opens, counted from its text, independently of any parser. */
const openedTags = (markup: string): Map<string, number> => tally(Array.from(markup.matchAll(/<([a-zA-Z][\w:-]*)/g), ([, name = ""]) => name));

const elementCounts = (document_: Document): Map<string, number> => tally(Array.from(document_.getElementsByTagName("*"), (each) => each.tagName));

const FIXTURES = ["c01-line-breaks", "c02-escaped-codes", "c06-shapes", "c07-links", "c08-subgraphs", "c12-reported"];

describe("reading Mermaid's drawing", () => {
  for (const name of FIXTURES) {
    it(`gives well-formed SVG with a size for ${name}`, () => {
      const { svg, width, height } = readMermaidSvg(drawn(name));
      expect(width).toBeGreaterThan(0);
      expect(height).toBeGreaterThan(0);
      const document_ = parse(svg);
      expect(document_.getElementsByTagName("parsererror")).toHaveLength(0);
      expect(document_.documentElement.getAttribute("width")).toBe(String(width));
    });
  }

  for (const name of FIXTURES) {
    it(`keeps every element of ${name}`, () => {
      expect(elementCounts(parse(readMermaidSvg(drawn(name)).svg))).toEqual(openedTags(drawn(name)));
    });
  }

  it("keeps every node shape and its label (C6)", () => {
    const document_ = parse(readMermaidSvg(drawn("c06-shapes")).svg);
    const labels = Array.from(document_.getElementsByTagName("p"), (each) => each.textContent);
    expect(labels).toEqual(["Rectangle", "Rounded", "Stadium", "Subroutine", "Cylinder", "Circle", "Flag", "Decision", "Hexagon",
      "Parallelogram", "Back parallelogram", "Trapezoid", "Inverted trapezoid", "Double circle"]);
  });

  it("keeps circle, cross and two-way arrowheads and the markers they point to (C7)", () => {
    const document_ = parse(readMermaidSvg(drawn("c07-links")).svg);
    const used = Array.from(document_.querySelectorAll("[marker-end], [marker-start]"), (each) =>
      [each.getAttribute("marker-end"), each.getAttribute("marker-start")]).flat().filter((each) => each !== null);
    for (const kind of ["circleEnd", "crossEnd", "pointEnd", "pointStart"]) expect(used.some((each) => each.includes(kind))).toBe(true);
    for (const reference of used) {
      const id = /url\(#(.+)\)/.exec(reference)?.[1] ?? "";
      expect(document_.getElementById(id)?.tagName).toBe("marker");
    }
    expect(Array.from(document_.getElementsByTagName("p"), (each) => each.textContent)).toEqual(
      expect.arrayContaining(["labelled", "dotted label", "thick label"]));
  });

  it("keeps nested and empty subgraphs with their titles (C8)", () => {
    const document_ = parse(readMermaidSvg(drawn("c08-subgraphs")).svg);
    const clusters = Array.from(document_.querySelectorAll("g.cluster"));
    expect(clusters).toHaveLength(3);
    expect(clusters.map((each) => each.querySelector("p")?.textContent).sort((a = "", b = "") => a.localeCompare(b))).toEqual(["Empty group", "Inner group", "Outer group"]);
  });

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
