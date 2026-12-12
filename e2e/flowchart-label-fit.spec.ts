import { expect, test } from "@playwright/test";

// A flowchart node grows to fit its label, so a long label is shown whole rather than cut off.

const LONG = "Validate the customer's shipping address against the postal service records before dispatch";

for (const shape of ["Rectangle", "Diamond", "Circle", "Hexagon"]) {
  test(`a ${shape} node grows to show the whole of a long label`, async ({ page }) => {
    await page.goto("#/new/flowchart");
    const canvas = page.getByRole("region", { name: "Diagram canvas" });
    await page.getByRole("button", { name: shape, exact: true }).click();
    const editor = page.getByTestId("inline-label-editor");
    await editor.fill(LONG);
    await editor.press("Enter");
    await expect(editor).toHaveCount(0);

    const node = canvas.locator(".react-flow__node");
    await expect(node.getByTestId("node-label")).toHaveText(LONG);
    const box = await node.boundingBox();
    if (!box) throw new Error("The node must be visible");
    expect(box.width).toBeGreaterThan(160);
    expect(box.height).toBeGreaterThan(64);
    // The text inside the label is no larger than the room it is given: nothing is clipped.
    const clipped = await node.getByTestId("node-label").evaluate((label) => {
      const text = label.firstElementChild as HTMLElement;
      return text.scrollHeight > label.clientHeight || text.scrollWidth > label.clientWidth;
    });
    expect(clipped).toBe(false);
  });
}
