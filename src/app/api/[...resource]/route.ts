import type { NextRequest } from "next/server";
import SECTORS from "../../../constants/SECTORS";
import isFilterExpression from "../../../lib/isFilterExpression";
import { apiError, respond, stockFundamentals } from "../../../lib/mockApi";
import {
  findMockStock,
  generateMockStocks,
  getMockHistory,
} from "../../../lib/mockDataGenerator";

export const dynamic = "force-dynamic";

type Context = { params: { resource: string[] } };
const PRESET_COOKIE = "stock-screener-presets";
const PRESET_ITEM_PREFIX = "stock-screener-preset-";

function parseCookie(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
}

function readPresets(request: NextRequest): unknown[] {
  const legacy = parseCookie(request.cookies.get(PRESET_COOKIE)?.value ?? "[]");
  const items = request.cookies
    .getAll()
    .filter(({ name }) => name.startsWith(PRESET_ITEM_PREFIX))
    .map(({ value }) => parseCookie(value));
  return [...(Array.isArray(legacy) ? legacy : []), ...items].filter(
    (preset: unknown) =>
      Boolean(
        preset &&
        typeof preset === "object" &&
        "expression" in preset &&
        isFilterExpression(preset.expression) &&
        "id" in preset &&
        typeof preset.id === "string" &&
        "name" in preset &&
        typeof preset.name === "string",
      ),
  );
}

export function GET(request: NextRequest, { params }: Context) {
  const start = performance.now();
  const [resource, symbol, section, extra] = params.resource;
  if (resource === "sectors" && !symbol) {
    const taxonomy = new Map<string, string[]>();
    SECTORS.forEach(({ name, industries }) => {
      taxonomy.set(name, [...(taxonomy.get(name) ?? []), ...industries]);
    });
    return respond(
      Array.from(taxonomy, ([name, industries]) => ({ name, industries })),
      start,
    );
  }
  if (resource === "indices" && !symbol) {
    const composition = new Map<string, string[]>();
    generateMockStocks().forEach((stock) =>
      stock.indexMembership.forEach((name) => {
        const constituents = composition.get(name) ?? [];
        constituents.push(stock.symbol);
        composition.set(name, constituents);
      }),
    );
    return respond(
      Array.from(composition, ([name, constituents]) => ({
        name,
        constituents,
      })),
      start,
    );
  }
  if (resource === "filters" && symbol === "presets" && !section) {
    return respond(readPresets(request), start);
  }
  if (resource !== "stocks" || extra)
    return apiError(404, "NOT_FOUND", "Resource not found", start);
  if (!symbol) {
    const page = Number(request.nextUrl.searchParams.get("page") ?? 1);
    const pageSize = Number(
      request.nextUrl.searchParams.get("pageSize") ?? 5000,
    );
    if (
      !Number.isSafeInteger(page) ||
      page < 1 ||
      !Number.isSafeInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 5000
    ) {
      return apiError(
        400,
        "INVALID_PAGE",
        "Use a positive page and a page size from 1 to 5000",
        start,
      );
    }
    const universe = generateMockStocks();
    const offset = (page - 1) * pageSize;
    return respond(universe.slice(offset, offset + pageSize), start, {
      page,
      pageSize,
      total: universe.length,
    });
  }
  const stock = findMockStock(symbol)?.stock;
  if (!stock)
    return apiError(404, "UNKNOWN_SYMBOL", "Stock symbol not found", start);
  if (section === "history") return respond(getMockHistory(symbol), start);
  if (section === "fundamentals")
    return respond(stockFundamentals(stock), start);
  if (!section)
    return respond({ ...stock, fundamentals: stockFundamentals(stock) }, start);
  return apiError(404, "NOT_FOUND", "Resource not found", start);
}

export async function POST(request: NextRequest, { params }: Context) {
  const start = performance.now();
  if (params.resource.join("/") !== "filters/presets") {
    return apiError(404, "NOT_FOUND", "Resource not found", start);
  }
  try {
    const input: unknown = await request.json();
    if (
      !input ||
      typeof input !== "object" ||
      !("name" in input) ||
      !("expression" in input) ||
      typeof input.name !== "string" ||
      !input.name.trim() ||
      input.name.length > 80 ||
      !isFilterExpression(input.expression)
    ) {
      return apiError(
        400,
        "INVALID_PRESET",
        "A name and expression are required",
        start,
      );
    }
    const preset = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      expression: input.expression,
    };
    const projected = JSON.stringify([...readPresets(request), preset]);
    if (encodeURIComponent(projected).length > 3600) {
      return apiError(409, "PRESET_CAPACITY", "Preset storage is full", start);
    }
    const response = respond(preset, start);
    // Independent cookie keys let concurrent same-browser saves merge in the cookie jar.
    response.cookies.set(
      `${PRESET_ITEM_PREFIX}${preset.id}`,
      JSON.stringify(preset),
      {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 31536000,
      },
    );
    return response;
  } catch {
    return apiError(
      400,
      "INVALID_JSON",
      "Request body must contain valid JSON",
      start,
    );
  }
}
