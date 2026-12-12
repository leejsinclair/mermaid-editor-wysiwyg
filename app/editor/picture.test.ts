import { describe, expect, it, vi } from "vitest";
import { en } from "../text/en";
import { mermaidPicture } from "./picture";

// A picture of Mermaid's drawing is refused, without drawing, while the source is checked or when Mermaid rejects it.

describe("mermaidPicture", () => {
  it("refuses a source still being checked", async () => {
    const draw = vi.fn();
    await expect(mermaidPicture("flowchart TD", { kind: "checking" }, "", draw)).rejects.toThrow(en.exportImage.checking);
    expect(draw).not.toHaveBeenCalled();
  });

  it("refuses a source Mermaid rejects, with the reason", async () => {
    const draw = vi.fn();
    await expect(mermaidPicture("flowchart TD", { kind: "invalid", reason: "Parse error" }, "", draw)).rejects.toThrow("Parse error");
    expect(draw).not.toHaveBeenCalled();
  });

  it("passes on the reason Mermaid could not draw the source", async () => {
    const draw = vi.fn(() => Promise.resolve({ error: "No diagram type detected" }));
    await expect(mermaidPicture("x", { kind: "valid" }, "", draw)).rejects.toThrow("No diagram type detected");
  });
});
