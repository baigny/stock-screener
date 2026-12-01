"use client";

import { useQuery } from "@tanstack/react-query";
import type { ApiResponse } from "../types/api";
import type { Stock } from "../types/stock";

export default function useStockData() {
  return useQuery({
    queryKey: ["stocks", "universe"],
    queryFn: async ({ signal }) => {
      const response = await fetch("/api/stocks", { signal });
      const payload = (await response.json()) as ApiResponse<Stock[]>;
      if (!payload.success) throw new Error(payload.error.message);
      if (!response.ok) throw new Error("Unable to load simulated stocks.");
      return payload.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
