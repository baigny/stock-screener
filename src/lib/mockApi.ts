import { NextResponse } from "next/server";
import type { ApiMeta, ApiResponse } from "../types/api";
import type { Fundamentals, Stock } from "../types/stock";

export function respond<T>(
  data: T,
  start: number,
  options: Partial<Pick<ApiMeta, "page" | "pageSize" | "total">> = {},
) {
  const count = Array.isArray(data) ? data.length : 1;
  const meta = {
    total: count,
    page: 1,
    pageSize: count,
    ...options,
    timestamp: new Date().toISOString(),
    executionTimeMs: Math.round(performance.now() - start),
  };
  return NextResponse.json<ApiResponse<T>>({ success: true, data, meta });
}

export function apiError(
  status: number,
  code: string,
  message: string,
  start: number,
) {
  return NextResponse.json<ApiResponse<never>>(
    {
      success: false,
      data: null,
      meta: {
        total: 0,
        page: 1,
        pageSize: 0,
        timestamp: new Date().toISOString(),
        executionTimeMs: Math.round(performance.now() - start),
      },
      error: { code, message },
    },
    { status },
  );
}

export function stockFundamentals(stock: Stock): Fundamentals {
  const { pe, pb, roe, roce, debtToEquity, currentRatio } = stock;
  const equity = stock.marketCap / pb;
  const liabilities = equity * debtToEquity;
  const netProfit = (equity * roe) / 100;
  const operatingProfit = ((equity + liabilities) * roce) / 100;
  return {
    balanceSheet: { assets: equity + liabilities, equity, liabilities },
    profitAndLoss: {
      revenue: Math.max(stock.marketCap * 0.1, Math.abs(operatingProfit) * 4),
      operatingProfit,
      netProfit,
    },
    ratios: { pe, pb, roe, roce, debtToEquity, currentRatio },
  };
}
