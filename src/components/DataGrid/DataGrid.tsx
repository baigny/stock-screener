"use client";

import Link from "next/link";
import { useMemo } from "react";

import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { useStockStore } from "../../stores/stockStore";
import type { Stock } from "../../types/stock";
import stockColumns from "./stockColumns";

const columns = stockColumns();

export default function DataGrid({ stocks }: { stocks: Stock[] }) {
  const selected = useStockStore((state) => state.selectedSymbol);
  const setSelected = useStockStore((state) => state.setSelectedSymbol);
  const sort = useStockStore((state) => state.sortConfig);
  const setSort = useStockStore((state) => state.setSortConfig);
  const sorting = useMemo<SortingState>(
    () => (sort ? [{ id: sort.column, desc: sort.direction === "desc" }] : []),
    [sort],
  );
  const table = useReactTable({
    data: stocks,
    columns,
    getRowId: (row) => row.symbol,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize: 50 } },
    state: { sorting },
    enableMultiSort: false,
    onSortingChange: (updater) => {
      const [next] = typeof updater === "function" ? updater(sorting) : updater;
      setSort(
        next
          ? {
              column: next.id as keyof Stock,
              direction: next.desc ? "desc" : "asc",
            }
          : null,
      );
    },
    columnResizeMode: "onChange",
    sortDescFirst: false,
  });
  return (
    <section aria-label="Stock results" className="space-y-3">
      <p className="text-sm">
        {stocks.length.toLocaleString("en-IN")} simulated stocks
      </p>
      <div className="max-h-[65vh] overflow-auto rounded-xl border border-slate-200 bg-white">
        <table
          className="table-fixed border-separate border-spacing-0 text-sm"
          style={{ width: table.getTotalSize() }}
        >
          <caption className="sr-only">Simulated stock universe</caption>
          <thead className="sticky top-0 z-10 bg-slate-100">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  let sortDirection: "ascending" | "descending" | undefined;
                  if (sorted)
                    sortDirection =
                      sorted === "asc" ? "ascending" : "descending";
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sortDirection}
                      className="relative text-left"
                      style={{ width: header.getSize() }}
                    >
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="w-full truncate px-3 py-2 pr-5 text-left font-semibold"
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                        {sorted && (
                          <span aria-hidden="true">
                            {sorted === "asc" ? " ↑" : " ↓"}
                          </span>
                        )}
                      </button>
                      <span
                        aria-hidden="true"
                        onMouseDown={header.getResizeHandler()}
                        onTouchStart={header.getResizeHandler()}
                        className="absolute inset-y-0 right-0 w-2 cursor-col-resize touch-none border-r border-slate-300"
                      />
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={
                  selected === row.id
                    ? "bg-blue-100"
                    : "odd:bg-white even:bg-slate-50 hover:bg-blue-50"
                }
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="truncate px-3 py-2">
                    {cell.column.id === "symbol" ? (
                      <Link
                        href={`/screener/${row.id}`}
                        className="font-semibold text-blue-700"
                        onClick={() => setSelected(row.id)}
                      >
                        {row.id}
                      </Link>
                    ) : (
                      flexRender(cell.column.columnDef.cell, cell.getContext())
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav
        className="flex items-center gap-4 text-sm"
        aria-label="Stock results pages"
      >
        <button
          type="button"
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          className="rounded border px-3 py-1 disabled:opacity-40"
        >
          Previous
        </button>
        <span>
          Page {table.getState().pagination.pageIndex + 1} of{" "}
          {Math.max(1, table.getPageCount())}
        </span>
        <button
          type="button"
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          className="rounded border px-3 py-1 disabled:opacity-40"
        >
          Next
        </button>
      </nav>
    </section>
  );
}
