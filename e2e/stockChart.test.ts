// eslint-disable-next-line import/no-extraneous-dependencies -- Playwright only runs browser tests.
import { expect, test } from "@playwright/test";

test("opens the selected stock chart and supports indicator, timeframe and keyboard controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/screener");
  const grid = page.getByRole("grid");
  await expect(grid).toHaveAttribute("aria-rowcount", "5001");
  const first = grid.getByRole("row").nth(1);
  const symbol = await first.getByRole("link").textContent();
  await first.getByRole("gridcell").nth(1).click();
  await expect(page).toHaveURL(new RegExp(`/screener/${symbol}$`));
  const section = page.getByRole("region", { name: `${symbol} price chart` });
  const plot = section.getByRole("application");
  await expect(plot.locator("canvas").first()).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Stock chart", exact: true }),
  ).toBeFocused();
  await section.getByRole("checkbox", { name: "EMA", exact: true }).check();
  await section
    .getByRole("checkbox", { name: "Bollinger Bands", exact: true })
    .check();
  await section.getByRole("checkbox", { name: "RSI", exact: true }).check();
  await section
    .getByRole("checkbox", { name: "Volume Profile", exact: true })
    .check();
  await expect(section.getByText("RSI 14")).toBeVisible();
  await expect(
    section.getByLabel("Volume profile", { exact: true }),
  ).toBeVisible();
  await plot.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(section.getByRole("status")).toContainText("Volume");
  const download = page.waitForEvent("download");
  await section.getByRole("button", { name: "Download PNG" }).click();
  expect((await download).suggestedFilename()).toBe(`${symbol}-1Y.png`);

  await section.getByRole("button", { name: "1W", exact: true }).click();
  await section.getByRole("button", { name: "Show data table" }).click();
  await expect(section.getByRole("table").getByRole("row")).toHaveCount(6);
  await section.getByRole("button", { name: "5Y", exact: true }).click();
  expect(
    await section.getByRole("table").getByRole("row").count(),
  ).toBeGreaterThan(250);
  await section.getByRole("button", { name: "Show chart" }).click();
  await page.setViewportSize({ width: 390, height: 780 });
  await expect
    .poll(
      async () =>
        (await plot.locator("canvas").first().boundingBox())?.width ?? Infinity,
    )
    .toBeLessThan(390);
});
