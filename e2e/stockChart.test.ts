// eslint-disable-next-line import/no-extraneous-dependencies -- Playwright only runs browser tests.
import { expect, test } from "@playwright/test";

test("opens the selected stock chart and supports indicator, timeframe and keyboard controls", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/screener");
  const grid = page.getByRole("grid");
  await expect(grid).toHaveAttribute("aria-rowcount", "5001", {
    timeout: 20_000,
  });
  await page.getByText("Custom", { exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("spinbutton", { name: "Row number" }),
  ).toBeFocused();
  const first = grid.getByRole("row").nth(1);
  const symbol = await first.getByRole("link").textContent();
  await first.getByRole("gridcell").nth(1).click();
  await expect(page).toHaveURL(/\/screener$/);
  const section = page.getByRole("region", { name: `${symbol} price chart` });
  const plot = section.getByRole("application");
  await expect(plot.locator("canvas").first()).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Stock chart", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(grid).toBeFocused();
  await page.keyboard.press("Tab");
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
  const rows = section.getByRole("table").getByRole("row");
  await expect(rows).toHaveCount(6);
  await section.getByRole("button", { name: "1D", exact: true }).click();
  await expect(rows).toHaveCount(2);
  await section.getByRole("button", { name: "1M", exact: true }).click();
  await expect(rows).toHaveCount(22);
  await section.getByRole("button", { name: "3M", exact: true }).click();
  await expect(rows).toHaveCount(64);
  await section.getByRole("button", { name: "1Y", exact: true }).click();
  await expect(rows).toHaveCount(253);
  await section.getByRole("button", { name: "5Y", exact: true }).click();
  await expect.poll(() => rows.count()).toBeGreaterThan(250);
  await section.getByRole("button", { name: "Show chart" }).click();
  await page.setViewportSize({ width: 390, height: 780 });
  await expect
    .poll(
      async () =>
        (await plot.locator("canvas").first().boundingBox())?.width ?? Infinity,
    )
    .toBeLessThan(390);
});

test("shows a cursor tooltip and changes the visible range with wheel, drag, and reset", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/screener/SIM0001");
  const plot = page.getByRole("application");
  await expect(plot.locator("canvas").first()).toBeVisible();
  const range = page.getByLabel("Visible date range");
  const initial = await range.textContent();
  const box = await plot.boundingBox();
  if (!box) throw new Error("Chart plot has no bounds");
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await expect(page.getByRole("tooltip")).toContainText(
    /Open.*High.*Low.*Close.*Volume/s,
  );
  await page.mouse.wheel(0, -480);
  await expect(range).not.toHaveText(initial ?? "");

  const zoomed = await range.textContent();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 180, y, { steps: 10 });
  await page.mouse.up();
  await expect(range).not.toHaveText(zoomed ?? "");
  const panned = await range.textContent();
  const [first, last] = (panned ?? "").split(" to ");
  const chart = page.getByRole("region", { name: "SIM0001 price chart" });
  await chart.getByRole("button", { name: "Show data table" }).click();
  const dates = chart.getByRole("table").getByRole("rowheader");
  await expect(dates.first()).toHaveText(first);
  await expect(dates.last()).toHaveText(last);
  await chart.getByRole("button", { name: "Show chart" }).click();
  await expect(range).toHaveText(panned ?? "");
  await page.mouse.dblclick(x, y);
  await expect(range).toHaveText(initial ?? "");
});

test("zooms the mobile chart with a two-finger pinch", async ({ browser }) => {
  const context = await browser.newContext({
    baseURL: "http://127.0.0.1:3000",
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    await page.goto("/screener/SIM0001");
    const plot = page.getByRole("application");
    await plot.scrollIntoViewIfNeeded();
    await expect(plot.locator("canvas").first()).toBeVisible();
    const range = page.getByLabel("Visible date range");
    const initial = await range.textContent();
    const box = await plot.boundingBox();
    if (!box) throw new Error("Chart plot has no bounds");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const session = await context.newCDPSession(page);
    const points = (distance: number) => [
      { x: x - distance, y, id: 1 },
      { x: x + distance, y, id: 2 },
    ];
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: points(25),
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: points(50),
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: points(90),
    });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(range).not.toHaveText(initial ?? "");
  } finally {
    await context.close();
  }
});
