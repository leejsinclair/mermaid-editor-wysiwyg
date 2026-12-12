import { readdirSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { importDialog, openImportWithPointer, paste } from "./support/import";

// Spec 010 (FR-001, FR-005, FR-006, FR-007): every candidate condition C1 to C12 is imported from its own fixture and exported as a
// PNG from both picture sources, by both save and copy. Each case checks a PNG of a sane size comes back, and on failure reports the
// error message the app showed.

const FIXTURES = join(import.meta.dirname, "fixtures", "png-export");
const CASES = readdirSync(FIXTURES)
  .filter((name) => name.endsWith(".mmd"))
  .sort((a, b) => a.localeCompare(b))
  .map((name) => ({ name: name.replace(/\.mmd$/, ""), source: readFileSync(join(FIXTURES, name), "utf8") }));
const SOURCES = { mermaid: /Mermaid drawing/, canvas: /Editor canvas/ } as const;
type Source = keyof typeof SOURCES;

const messages = (page: Page): Locator => page.getByRole("status", { name: "Messages" });

/** The width and height a PNG declares in its header, after checking its signature. */
function pngSize(bytes: Buffer): { width: number; height: number } {
  expect(bytes.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/** Imports the source as a new diagram and, unless told not to, waits for it to show as valid. */
async function importSource(page: Page, source: string, wait = true): Promise<void> {
  await openImportWithPointer(page);
  await paste(page, source);
  await importDialog(page).getByRole("button", { name: "Import" }).click();
  await expect(page).toHaveURL(/#\/d\/[^/]+$/);
  if (wait) await expect(page.getByRole("button", { name: /Mermaid source/ })).toContainText("Valid");
}

async function openExport(page: Page, source: Source): Promise<Locator> {
  await page.getByRole("button", { name: "Export image…" }).click();
  const dialog = page.getByRole("dialog", { name: "Export image" });
  await dialog.getByRole("radio", { name: SOURCES[source] }).check();
  return dialog;
}

/** The message shown after an export: the success text, or the error the app reported. */
async function outcome(page: Page): Promise<string> {
  const shown = messages(page);
  await expect(shown).toContainText(/The picture was offered|Picture copied|could not be/, { timeout: 30_000 });
  return (await shown.textContent()) ?? "";
}

/** Saves a PNG and returns its bytes, or fails with the message the app showed. */
async function savePng(page: Page, source: Source): Promise<Buffer> {
  const dialog = await openExport(page, source);
  const download = page.waitForEvent("download", { timeout: 30_000 }).catch(() => undefined);
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  const shown = await outcome(page);
  expect(shown, `Save PNG reported: ${shown}`).toContain("The picture was offered for download.");
  const file = await download;
  if (!file) throw new Error("No download came back");
  return readFile(await file.path());
}

/** Copies a PNG and returns the bytes of the picture on the clipboard, or fails with the message the app showed. */
async function copyPng(page: Page, source: Source): Promise<Buffer> {
  const dialog = await openExport(page, source);
  await dialog.getByRole("button", { name: "Copy PNG" }).click();
  const shown = await outcome(page);
  expect(shown, `Copy PNG reported: ${shown}`).toContain("Picture copied.");
  const bytes = await page.evaluate(async () => {
    const item = (await navigator.clipboard.read()).find((each) => each.types.includes("image/png"));
    if (!item) return [];
    return [...new Uint8Array(await (await item.getType("image/png")).arrayBuffer())];
  });
  return Buffer.from(bytes);
}

for (const fixture of CASES) {
  for (const source of ["mermaid", "canvas"] as const) {
    for (const how of ["save", "copy"] as const) {
      test(`${fixture.name}: ${how} PNG of the ${source === "mermaid" ? "Mermaid drawing" : "editor canvas"}`, async ({ page }) => {
        // C10 exports straight after the import on purpose, without waiting for the source to show as valid.
        await importSource(page, fixture.source, !fixture.name.startsWith("c10-"));
        const size = pngSize(how === "save" ? await savePng(page, source) : await copyPng(page, source));
        expect(size.width).toBeGreaterThan(50);
        expect(size.height).toBeGreaterThan(50);
      });
    }
  }
}

// C6 to C8 again, from the fixture source itself (FR-007): importing drops subgraphs and approximates some shapes and arrowheads,
// so the matrix above never exports them. Each original is drawn with the app's Mermaid setup and turned into a PNG by the app.
for (const fixture of CASES.filter((each) => /^c0[678]-/.test(each.name))) {
  test(`${fixture.name}: a PNG of the original source's Mermaid drawing`, async ({ page }) => {
    await page.goto("#/");
    const bytes = await page.evaluate(async (source) => {
      // The dev server serves the app's own modules by path; the specifiers are built here so the type check does not resolve them.
      const load = (path: string): Promise<Record<string, unknown>> => import(/* @vite-ignore */ path) as Promise<Record<string, unknown>>;
      const { drawWithMermaid } = (await load("/app/rendering/shared/MermaidPicture.tsx")) as {
        drawWithMermaid: (text: string) => Promise<{ svg?: string; error?: string }>;
      };
      const { mermaidSvgToPng } = (await load("/app/rendering/shared/pngExport.ts")) as {
        mermaidSvgToPng: (svg: string, background: string) => Promise<Blob>;
      };
      const drawn = await drawWithMermaid(source);
      if (drawn.svg === undefined) throw new Error(drawn.error);
      return [...new Uint8Array(await (await mermaidSvgToPng(drawn.svg, "#ffffff")).arrayBuffer())];
    }, fixture.source);
    const size = pngSize(Buffer.from(bytes));
    expect(size.width).toBeGreaterThan(50);
    expect(size.height).toBeGreaterThan(50);
  });
}

/**
 * The number of separate bands of text, row by row, in a PNG: each line of text is one band. A row holds text when some pixel
 * stands out from the row's most common colour, whatever the theme. Measured in the page, as the browser decodes the picture.
 */
async function textBands(page: Page, png: Buffer): Promise<number> {
  return page.evaluate(async (bytes) => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d");
    if (!context) return -1;
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
    // Only the middle of the picture, so the sides of a box do not count as text.
    const from = Math.floor(bitmap.width * 0.4);
    const to = Math.ceil(bitmap.width * 0.6);
    const luma = (at: number): number => Math.round(0.299 * (data[at] ?? 0) + 0.587 * (data[at + 1] ?? 0) + 0.114 * (data[at + 2] ?? 0));
    let bands = 0;
    let inside = false;
    for (let y = 0; y < bitmap.height; y++) {
      const row: number[] = [];
      for (let x = from; x < to; x++) row.push(luma((y * bitmap.width + x) * 4));
      const counts = new Map<number, number>();
      for (const value of row) counts.set(value, (counts.get(value) ?? 0) + 1);
      const common = [...counts].reduce((best, each) => (each[1] > best[1] ? each : best), [0, 0])[0];
      const text = row.some((value) => Math.abs(value - common) > 80);
      if (text && !inside) bands++;
      inside = text;
    }
    return bands;
  }, [...png]);
}

async function exported(page: Page, source: string, from: Source): Promise<Buffer> {
  await importSource(page, source);
  return savePng(page, from);
}

for (const source of ["mermaid", "canvas"] as const) {
  const where = source === "mermaid" ? "Mermaid drawing" : "editor canvas";

  // C1 (FR-002): a label with two line breaks shows two more lines of ink than the same words on one line.
  test(`line breaks show as separate lines in a PNG of the ${where}`, async ({ page }) => {
    const oneLine = await textBands(page, await exported(page, 'flowchart TD\n  a["one two three"]', source));
    const threeLines = await textBands(page, await exported(page, 'flowchart TD\n  a["one<br/>two<br/>three"]', source));
    expect(oneLine).toBeGreaterThan(0);
    expect(threeLines - oneLine).toBe(2);
  });

  // C2 (FR-003): escaped codes give exactly the picture the real characters give.
  test(`escaped codes show as the characters they stand for in a PNG of the ${where}`, async ({ page }) => {
    const typed = await exported(page, 'flowchart TD\n  a["call() a:b, c-d / e"]', source);
    const escaped = await exported(page, 'flowchart TD\n  a["call#40;#41; a#58;b#44; c#45;d #47; e"]', source);
    expect(escaped.equals(typed)).toBe(true);
  });
}

// FR-004: a picture the browser cannot make (forced: the canvas gives nothing back, as it does past its size limit) shows the
// error message, and the app stays usable.
test("a picture that cannot be made shows the error and leaves the app usable", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = function (callback: BlobCallback) {
      callback(null);
    };
  });
  await importSource(page, "flowchart TD\n  a[Start] --> b[End]");
  const dialog = await openExport(page, "mermaid");
  await dialog.getByRole("button", { name: "Save PNG" }).click();
  await expect(messages(page)).toContainText("The picture could not be made (the drawing could not be turned into a picture).");
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Export image…" }).click();
  await expect(page.getByRole("dialog", { name: "Export image" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Rectangle", exact: true }).click();
  await expect(page.getByRole("region", { name: "Diagram canvas" }).locator(".react-flow__node")).toHaveCount(3);
});
