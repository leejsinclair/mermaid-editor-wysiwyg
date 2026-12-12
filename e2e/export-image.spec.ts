import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { openPair, VIEWS } from "./support/items";

// The diagram can be saved or copied as a PNG picture, either as Mermaid draws it or as laid out on the editor canvas.

const SOURCES = { mermaid: /Mermaid drawing/, canvas: /Editor canvas/ } as const;

/** The width and height a PNG file declares in its header, after checking its signature. */
function pngSize(bytes: Buffer): { width: number; height: number } {
  expect(bytes.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

async function openExport(page: Page, source: keyof typeof SOURCES) {
  await page.getByRole("button", { name: "Export image…" }).click();
  const dialog = page.getByRole("dialog", { name: "Export image" });
  await dialog.getByRole("radio", { name: SOURCES[source] }).check();
  return dialog;
}

for (const view of VIEWS) {
  for (const source of ["mermaid", "canvas"] as const) {
    test(`a ${view} diagram is saved as a PNG of the ${source === "mermaid" ? "Mermaid drawing" : "editor canvas"}`, async ({ page }) => {
      await openPair(page, view);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: /Mermaid source/ })).toContainText("Valid");
      const dialog = await openExport(page, source);
      const [download] = await Promise.all([page.waitForEvent("download"), dialog.getByRole("button", { name: "Save PNG" }).click()]);

      expect(download.suggestedFilename()).toMatch(/\.png$/);
      const path = await download.path();
      const size = pngSize(await readFile(path));
      expect(size.width).toBeGreaterThan(100);
      expect(size.height).toBeGreaterThan(50);
      await expect(page.getByRole("status", { name: "Messages" })).toContainText("The picture was offered for download.");
    });
  }
}

test("Copy PNG puts a PNG of the diagram on the clipboard", async ({ page }) => {
  await openPair(page, "flowchart");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Mermaid source/ })).toContainText("Valid");
  const dialog = await openExport(page, "canvas");
  await dialog.getByRole("button", { name: "Copy PNG" }).click();

  await expect(page.getByRole("status", { name: "Messages" })).toContainText("Picture copied.");
  const types = await page.evaluate(async () => (await navigator.clipboard.read()).flatMap((item) => [...item.types]));
  expect(types).toContain("image/png");
});
