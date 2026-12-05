// eslint-disable-next-line import/no-extraneous-dependencies -- Playwright only runs browser tests.
import { expect, test } from "@playwright/test";
import type { ApiResponse } from "../src/types/api";
import type { Stock } from "../src/types/stock";

test("filters every above-average stock locally without refetching the universe", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  let stockRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/stocks") stockRequests += 1;
  });
  const response = page.waitForResponse(
    (entry) => new URL(entry.url()).pathname === "/api/stocks" && entry.ok(),
  );
  await page.goto("/screener");
  const result = (await (await response).json()) as ApiResponse<Stock[]>;
  if (!result.success) throw new Error(result.error.message);
  const grid = page.getByRole("grid");
  await expect(grid).toHaveAttribute("aria-rowcount", "5001");
  expect(stockRequests).toBe(1);

  const matches = result.data.filter(
    ({ volume, avgVolume20D }) => avgVolume20D > 0 && volume > avgVolume20D,
  );
  expect(
    matches.some(({ volume, avgVolume20D }) => volume >= 2 * avgVolume20D),
  ).toBe(true);
  const panel = page.getByRole("complementary", { name: "Filters" });
  await panel.getByText("Technical", { exact: true }).click();
  await panel
    .getByRole("group", { name: "Volume vs 20D average" })
    .getByRole("radio", { name: "Above", exact: true })
    .check();
  await expect(grid).toHaveAttribute(
    "aria-rowcount",
    String(matches.length + 1),
  );
  await grid.getByRole("button", { name: "Symbol", exact: true }).click();
  await panel.getByRole("button", { name: "Clear All Filters" }).click();
  await expect(grid).toHaveAttribute("aria-rowcount", "5001");
  expect(stockRequests).toBe(1);
});

test("applies seeded breakouts and restores the complete virtual grid", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/screener");
  const panel = page.getByRole("complementary", { name: "Filters" });
  const grid = page.getByRole("grid");
  await expect(grid).toHaveAttribute("aria-rowcount", "5001");
  await panel
    .getByRole("combobox", { name: "Apply preset" })
    .selectOption("Technical Breakout");
  await expect(panel.getByRole("status")).toHaveText(
    "Showing 18 of 5,000 stocks",
  );
  await expect(grid).toHaveAttribute("aria-rowcount", "19");

  await panel.getByRole("button", { name: "Clear All Filters" }).click();
  await expect(panel.getByRole("status")).toHaveText(
    "All filters cleared. Showing 5,000 of 5,000 stocks",
  );
  await expect(grid).toHaveAttribute("aria-rowcount", "5001");
  const resize = grid.getByRole("separator", { name: "Resize Symbol column" });
  await resize.focus();
  const before = Number(await resize.getAttribute("aria-valuenow"));
  await page.keyboard.press("ArrowRight");
  await expect(resize).toHaveAttribute("aria-valuenow", String(before + 10));
});

test("uses a dismissible mobile filter overlay and a compact grid", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/screener");
  const grid = page.getByRole("grid");
  await expect(grid).toHaveAttribute("aria-colcount", "4");
  const expand = page.getByRole("button", { name: "Expand filters" });
  await expand.click();
  const panel = page.getByRole("dialog", { name: "Filters" });
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute("aria-modal", "true");
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(expand).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("spinbutton", { name: "Row number" }),
  ).toBeFocused();
});

test("retains concurrent saved presets in the same browser session", async ({
  request,
}) => {
  const path = "/api/filters/presets";
  const expression = { operator: "and", children: [] };
  const saves = await Promise.all(
    ["Concurrent A", "Concurrent B"].map((name) =>
      request.post(path, { data: { name, expression } }),
    ),
  );
  expect(saves.map((response) => response.status())).toEqual([200, 200]);
  const result = await request.get(path);
  const { data } = await result.json();
  expect(data.map(({ name }: { name: string }) => name).sort()).toEqual([
    "Concurrent A",
    "Concurrent B",
  ]);
});
