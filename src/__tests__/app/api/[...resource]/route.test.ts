// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET, POST } from "../../../../app/api/[...resource]/route";

function get(path: string, query = "", cookie?: string) {
  const request = new NextRequest(`http://localhost/api/${path}${query}`, {
    headers: cookie ? { cookie } : {},
  });
  return GET(request, { params: { resource: path.split("/") } });
}

function post(path: string, body: string) {
  return POST(
    new NextRequest(`http://localhost/api/${path}`, { method: "POST", body }),
    {
      params: { resource: path.split("/") },
    },
  );
}

describe("mock stock API", () => {
  it("returns distinct pages from the same stock universe", async () => {
    const first = await get("stocks", "?pageSize=2").json();
    const second = await get("stocks", "?page=2&pageSize=2").json();
    expect(first).toMatchObject({
      success: true,
      meta: { total: 5000, page: 1, pageSize: 2 },
    });
    expect(second.meta).toMatchObject({ total: 5000, page: 2, pageSize: 2 });
    expect(first.data).toHaveLength(2);
    expect(second.data).toHaveLength(2);
    expect(
      new Set([...first.data, ...second.data].map(({ symbol }) => symbol)).size,
    ).toBe(4);
  });

  it.each([
    "?page=0",
    "?page=1.5",
    "?pageSize=0",
    "?pageSize=5001",
    "?pageSize=abc",
  ])("rejects invalid pagination %s", async (query) => {
    const response = get("stocks", query);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      success: false,
      error: { code: "INVALID_PAGE" },
    });
  });

  it("returns a stock with fundamentals and separate history", async () => {
    const detail = await get("stocks/SIM0001").json();
    const fundamentals = await get("stocks/SIM0001/fundamentals").json();
    const history = await get("stocks/SIM0001/history").json();
    expect(detail.data.symbol).toBe("SIM0001");
    expect(detail.data.fundamentals).toEqual(fundamentals.data);
    const { assets, equity, liabilities } = fundamentals.data.balanceSheet;
    expect(assets).toBeCloseTo(equity + liabilities);
    expect(history.success).toBe(true);
    expect(history.data.length).toBeGreaterThan(0);
  });

  it("serves sector taxonomy and index constituents", async () => {
    const sectors = await get("sectors").json();
    const indices = await get("indices").json();
    expect(sectors.data).toHaveLength(12);
    expect(sectors.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "IT",
          industries: expect.arrayContaining(["IT Services"]),
        }),
      ]),
    );
    expect(
      indices.data.find(({ name }: { name: string }) => name === "NIFTY 50")
        ?.constituents,
    ).toHaveLength(50);
  });

  it.each([
    ["unknown", "NOT_FOUND"],
    ["stocks/MISSING", "UNKNOWN_SYMBOL"],
    ["stocks/SIM0001/unknown", "NOT_FOUND"],
    ["stocks/SIM0001/history/extra", "NOT_FOUND"],
  ])("returns a typed 404 for %s", async (path, code) => {
    const response = get(path);
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      success: false,
      data: null,
      error: { code },
    });
  });

  it("persists a trimmed preset in the response cookie and reads it back", async () => {
    const path = "filters/presets";
    const expression = { operator: "and", children: [] };
    const response = await post(
      path,
      JSON.stringify({ name: " Sample ", expression }),
    );
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data).toEqual({
      id: expect.any(String),
      name: "Sample",
      expression,
    });
    const cookieName = `stock-screener-preset-${data.id}`;
    const cookie = response.cookies.get(cookieName);
    expect(cookie?.httpOnly).toBe(true);
    expect(
      (
        await get(
          path,
          "",
          `${cookieName}=${encodeURIComponent(cookie?.value ?? "")}`,
        ).json()
      ).data,
    ).toEqual([data]);
  });

  it("keeps both saves when concurrent POSTs start with the same cookies", async () => {
    const path = "filters/presets";
    const expression = { operator: "and", children: [] };
    const responses = await Promise.all(
      ["First", "Second"].map((name) =>
        post(path, JSON.stringify({ name, expression })),
      ),
    );
    const cookies = responses.flatMap((response) => response.cookies.getAll());
    expect(new Set(cookies.map(({ name }) => name)).size).toBe(2);
    const legacy = { id: "legacy", name: "Legacy", expression };
    const jar = [
      `stock-screener-presets=${encodeURIComponent(JSON.stringify([legacy]))}`,
      ...cookies.map(
        ({ name, value }) => `${name}=${encodeURIComponent(value)}`,
      ),
    ].join("; ");
    const { data } = await get(path, "", jar).json();
    expect(data.map(({ name }: { name: string }) => name).sort()).toEqual([
      "First",
      "Legacy",
      "Second",
    ]);
  });

  it.each(["", "%7B", "%7B%7D"])(
    "treats an invalid or empty preset cookie as empty (%s)",
    async (value) => {
      const response = get(
        "filters/presets",
        "",
        `stock-screener-presets=${value}`,
      );
      expect((await response.json()).data).toEqual([]);
    },
  );

  it.each([
    ["{", "INVALID_JSON", 400],
    ['{"name":" "}', "INVALID_PRESET", 400],
    ['{"name":"sample","expression":false}', "INVALID_PRESET", 400],
    ['{"name":"sample","expression":[]}', "INVALID_PRESET", 400],
    [
      '{"name":"sample","expression":{"operator":"unknown"}}',
      "INVALID_PRESET",
      400,
    ],
    [
      '{"name":"sample","expression":{"id":"pe","enabled":true,"field":"pe","operator":"contains","value":"10"}}',
      "INVALID_PRESET",
      400,
    ],
    [
      JSON.stringify({
        name: "sample",
        expression: {
          id: "company",
          field: "companyName",
          operator: "contains",
          enabled: true,
          value: "x".repeat(3600),
        },
      }),
      "PRESET_CAPACITY",
      409,
    ],
  ])("rejects preset requests with %s", async (body, code, status) => {
    const response = await post("filters/presets", body);
    expect(response.status).toBe(status);
    expect((await response.json()).error.code).toBe(code);
  });

  it("rejects POST on the read-only stock route", async () => {
    const response = await post("stocks", "{}");
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      error: { code: "NOT_FOUND" },
    });
    expect(response.headers.has("set-cookie")).toBe(false);
  });
});
