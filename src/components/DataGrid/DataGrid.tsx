"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from "react";

import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
  type Column,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import useGridColumnVisibility from "../../hooks/useGridColumnVisibility";
import { moveGridPosition, type GridPosition } from "../../lib/gridNavigation";
import { useStockStore } from "../../stores/stockStore";
import type { Stock } from "../../types/stock";
import stockColumns from "./stockColumns";

const columns = stockColumns();
const columnIds = columns.flatMap(({ id }) => (id ? [id] : []));
const ROW_HEIGHT = 36;
const OVERSCAN = 10;
const estimateRowSize = () => ROW_HEIGHT;

function pinnedStyle(column: Column<Stock>, header = false): CSSProperties {
  if (column.getIsPinned() !== "left") return {};
  return {
    position: "sticky",
    left: column.getStart("left"),
    zIndex: header ? 2 : 1,
    boxShadow: column.getIsLastColumn("left")
      ? "3px 0 4px -3px rgb(15 23 42 / 0.4)"
      : undefined,
  };
}

export default function DataGrid({
  stocks,
  onOpenStock,
  onTabToChart,
}: {
  stocks: Stock[];
  onOpenStock?: (symbol: string) => boolean;
  onTabToChart?: () => void;
}) {
  const scrollContainer = useRef<HTMLDivElement>(null);
  const gridId = useId();
  const router = useRouter();
  const shortcuts = useRef<HTMLDialogElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const [menuColumn, setMenuColumn] = useState<string | null>(null);
  const [active, setActive] = useState<GridPosition | null>(null);
  const toggleWatchlist = useStockStore((state) => state.toggleWatchlist);
  const watchlist = useStockStore((state) => state.watchlist);
  const [announcement, setAnnouncement] = useState("");
  const selected = useStockStore((state) => state.selectedSymbol);
  const setSelected = useStockStore((state) => state.setSelectedSymbol);
  const sort = useStockStore((state) => state.sortConfig);
  const columnVisibility = useGridColumnVisibility(columnIds);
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
    initialState: { columnPinning: { left: ["symbol"] } },
    state: { sorting, columnVisibility },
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
  const { rows } = table.getRowModel();
  const getRowKey = useCallback((index: number) => rows[index].id, [rows]);
  const visibleColumns = [
    ...table.getLeftVisibleLeafColumns(),
    ...table.getCenterVisibleLeafColumns(),
  ];
  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollContainer.current,
    estimateSize: estimateRowSize,
    getItemKey: getRowKey,
    overscan: OVERSCAN,
    scrollMargin: ROW_HEIGHT,
    scrollPaddingStart: ROW_HEIGHT,
  });
  const virtualRows = rowVirtualizer.getVirtualItems();
  const first = virtualRows[0];
  const last = virtualRows.at(-1);
  const paddingTop = first ? first.start - ROW_HEIGHT : 0;
  const paddingBottom =
    rowVirtualizer.getTotalSize() - (last ? last.end - ROW_HEIGHT : 0);

  function cellId(row: number, column: number) {
    return `${gridId}-${row}-${column}`;
  }

  function openStock(symbol: string) {
    setSelected(symbol);
    if (!onOpenStock?.(symbol)) router.push(`/screener/${symbol}`);
  }

  function handleGridKey(event: KeyboardEvent<HTMLTableElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Tab" && !event.shiftKey && onTabToChart) {
      event.preventDefault();
      onTabToChart();
      return;
    }
    if (!rows.length) return;
    const viewport = scrollContainer.current;
    if (!viewport) return;
    const topRow = Math.min(
      rows.length - 1,
      Math.floor(viewport.scrollTop / ROW_HEIGHT),
    );
    const position =
      active &&
      active.row < rows.length &&
      active.column < visibleColumns.length
        ? active
        : { row: topRow, column: 0 };
    const pageRows = Math.max(
      1,
      Math.floor((viewport.clientHeight - ROW_HEIGHT) / ROW_HEIGHT),
    );
    const next = moveGridPosition(
      position,
      event.key,
      rows.length,
      visibleColumns.length,
      pageRows,
    );
    if (next) {
      event.preventDefault();
      setActive(next);
      rowVirtualizer.scrollToIndex(next.row, { align: "auto" });
      const column = visibleColumns[next.column];
      if (column.getIsPinned() !== "left") {
        const pinWidth = table.getLeftTotalSize();
        const start = pinWidth + column.getStart("center");
        const right = start + column.getSize();
        if (start < viewport.scrollLeft + pinWidth)
          viewport.scrollLeft = start - pinWidth;
        else if (right > viewport.scrollLeft + viewport.clientWidth)
          viewport.scrollLeft = right - viewport.clientWidth;
      }
      return;
    }
    const row = rows[position.row];
    if (!row) return;
    if (event.key === "Enter") {
      event.preventDefault();
      openStock(row.id);
    } else if (event.key === " ") {
      event.preventDefault();
      toggleWatchlist(row.id);
      setAnnouncement(
        watchlist.includes(row.id)
          ? `Removed ${row.id} from watchlist.`
          : `Added ${row.id} to watchlist.`,
      );
    }
  }

  function openShortcuts() {
    const dialog = shortcuts.current;
    if (dialog && !dialog.open) dialog.showModal();
  }

  function handleJump(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const row = Number(new FormData(event.currentTarget).get("row"));
    if (Number.isInteger(row) && row >= 1 && row <= rows.length) {
      setActive({ row: row - 1, column: 0 });
      rowVirtualizer.scrollToIndex(row - 1, { align: "start" });
    }
  }

  return (
    <section
      aria-label="Stock results"
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"
      onKeyDown={(event) => {
        if (
          event.key === "?" &&
          event.target instanceof HTMLElement &&
          !event.target.closest("input, textarea, dialog")
        ) {
          event.preventDefault();
          openShortcuts();
        }
      }}
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-slate-200 px-3 py-2.5">
        <p className="text-sm text-slate-600">
          <span className="font-semibold tabular-nums text-slate-900">
            {stocks.length.toLocaleString("en-IN")}
          </span>{" "}
          simulated stocks
        </p>
        <div className="flex items-center gap-3">
          <form
            onSubmit={handleJump}
            className="flex items-center gap-2 text-sm"
          >
            <label htmlFor={`${gridId}-row`} className="text-slate-600">
              Row<span className="sr-only"> number</span>
            </label>
            <input
              id={`${gridId}-row`}
              name="row"
              type="number"
              min={1}
              max={rows.length}
              required
              disabled={!rows.length}
              className="h-8 w-20 rounded border border-slate-300 px-2 tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-40"
            />
            <button
              type="submit"
              aria-label="Go to row"
              disabled={!rows.length}
              className="h-8 rounded bg-slate-900 px-2.5 font-medium text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-40"
            >
              Go
            </button>
          </form>
          <button
            type="button"
            onClick={openShortcuts}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts"
            className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <span aria-hidden="true">?</span>
          </button>
        </div>
      </div>
      <dialog
        ref={shortcuts}
        aria-labelledby={`${gridId}-shortcuts`}
        className="max-w-md rounded-xl p-5 shadow-xl backdrop:bg-black/40"
      >
        <h2 id={`${gridId}-shortcuts`} className="text-lg font-semibold">
          Grid keyboard shortcuts
        </h2>
        <ul className="my-4 space-y-1 text-sm">
          <li>Arrow keys: Move between cells.</li>
          <li>Enter: Open stock details.</li>
          <li>Space: Toggle the stock on your watchlist.</li>
          <li>Home / End: Jump to the first or last stock.</li>
          <li>Page Up / Page Down: Move one viewport.</li>
          <li>Tab: Move to the next focusable control.</li>
          <li>?: Open this shortcut guide.</li>
        </ul>
        <form method="dialog">
          <button type="submit" className="rounded border px-3 py-1">
            Close
          </button>
        </form>
      </dialog>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      <p id={`${gridId}-status`} aria-live="polite" className="sr-only">
        Showing {rows.length.toLocaleString("en-IN")} stocks.{" "}
        {sort
          ? `Sorted by ${table.getColumn(sort.column)?.columnDef.header ?? sort.column}, ${sort.direction === "asc" ? "ascending" : "descending"}.`
          : "Unsorted."}
      </p>
      <div
        ref={scrollContainer}
        className="min-h-0 flex-1 overflow-auto overscroll-contain"
      >
        <table
          className="table-fixed border-separate border-spacing-0 text-sm"
          style={{ width: table.getTotalSize() }}
          role="grid"
          aria-label="Simulated stock universe"
          aria-describedby={`${gridId}-status`}
          aria-rowcount={rows.length + 1}
          aria-colcount={visibleColumns.length}
          aria-activedescendant={
            active && virtualRows.some(({ index }) => index === active.row)
              ? cellId(active.row, active.column)
              : undefined
          }
          tabIndex={0}
          onKeyDown={handleGridKey}
          onFocus={(event) => {
            if (
              event.target === event.currentTarget &&
              !active &&
              rows.length
            ) {
              const row = Math.min(
                rows.length - 1,
                Math.floor(
                  (scrollContainer.current?.scrollTop ?? 0) / ROW_HEIGHT,
                ),
              );
              setActive({ row, column: 0 });
            }
          }}
        >
          <caption className="sr-only">Simulated stock universe</caption>
          <thead className="sticky top-0 z-10 bg-slate-100">
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} aria-rowindex={1}>
                {group.headers.map((header) => {
                  const { column } = header;
                  const sorted = column.getIsSorted();
                  const canPin = column.id !== "symbol";
                  const title = String(column.columnDef.header);
                  const menuOpen = menuColumn === column.id;
                  let sortDirection: "ascending" | "descending" | undefined;
                  if (sorted)
                    sortDirection =
                      sorted === "asc" ? "ascending" : "descending";
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-label={title}
                      aria-sort={sortDirection}
                      className="relative bg-slate-100 p-0 text-left"
                      style={{
                        width: header.getSize(),
                        ...pinnedStyle(column, true),
                      }}
                      onContextMenu={(event) => {
                        if (!canPin) return;
                        event.preventDefault();
                        setMenuColumn(column.id);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Escape" && menuOpen) {
                          event.stopPropagation();
                          menuTrigger.current?.focus();
                          setMenuColumn(null);
                        }
                      }}
                    >
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="block h-9 w-full truncate px-3 pr-8 text-left font-semibold"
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
                      {canPin && (
                        <button
                          ref={menuOpen ? menuTrigger : undefined}
                          type="button"
                          aria-label={`Column options for ${title}`}
                          aria-expanded={menuOpen}
                          onClick={() =>
                            setMenuColumn(menuOpen ? null : column.id)
                          }
                          className="absolute right-2 top-0 h-9 w-6 rounded text-slate-600 hover:bg-slate-200"
                        >
                          <span aria-hidden="true">…</span>
                        </button>
                      )}
                      {menuOpen && (
                        <div className="absolute left-0 top-full z-30 w-max rounded border bg-white shadow-md">
                          <button
                            type="button"
                            onClick={() => {
                              column.pin(column.getIsPinned() ? false : "left");
                              menuTrigger.current?.focus();
                              setMenuColumn(null);
                            }}
                            className="px-3 py-2 text-sm hover:bg-slate-100"
                          >
                            {column.getIsPinned()
                              ? "Unpin column"
                              : "Pin column left"}
                          </button>
                        </div>
                      )}
                      <span
                        role="separator"
                        aria-label={`Resize ${title} column`}
                        aria-orientation="vertical"
                        aria-valuemin={column.columnDef.minSize ?? 75}
                        aria-valuemax={1200}
                        aria-valuenow={header.getSize()}
                        tabIndex={0}
                        onKeyDown={(event) => {
                          if (
                            event.key !== "ArrowLeft" &&
                            event.key !== "ArrowRight"
                          )
                            return;
                          event.preventDefault();
                          const step = event.key === "ArrowLeft" ? -10 : 10;
                          const width = Math.min(
                            1200,
                            Math.max(
                              column.columnDef.minSize ?? 75,
                              header.getSize() + step,
                            ),
                          );
                          table.setColumnSizing((sizes) => ({
                            ...sizes,
                            [column.id]: width,
                          }));
                        }}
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
            {paddingTop > 0 && (
              <tr aria-hidden="true">
                <td colSpan={columns.length} style={{ height: paddingTop }} />
              </tr>
            )}
            {virtualRows.map(({ index, key }) => {
              const row = rows[index];
              const stripe = index % 2 === 0 ? "bg-white" : "bg-slate-50";
              const background = selected === row.id ? "bg-blue-100" : stripe;
              return (
                <tr
                  key={key}
                  aria-rowindex={index + 2}
                  style={{ height: ROW_HEIGHT }}
                  className={`group cursor-pointer ${background} hover:bg-blue-50`}
                  onClick={(event) => {
                    if (
                      event.target instanceof Element &&
                      event.target.closest("a")
                    )
                      return;
                    openStock(row.id);
                  }}
                >
                  {row.getVisibleCells().map((cell, columnIndex) => (
                    <td
                      key={cell.id}
                      id={cellId(index, columnIndex)}
                      aria-colindex={columnIndex + 1}
                      style={pinnedStyle(cell.column)}
                      className={`truncate px-3 ${cell.column.getIsPinned() ? `${background} group-hover:bg-blue-50` : ""} ${active?.row === index && active.column === columnIndex ? "outline outline-2 -outline-offset-2 outline-blue-600" : ""}`}
                    >
                      {cell.column.id === "symbol" ? (
                        <Link
                          href={`/screener/${row.id}`}
                          tabIndex={-1}
                          className="font-semibold text-blue-700"
                          onClick={(event) => {
                            setSelected(row.id);
                            if (
                              !event.ctrlKey &&
                              !event.metaKey &&
                              !event.shiftKey &&
                              !event.altKey &&
                              onOpenStock?.(row.id)
                            )
                              event.preventDefault();
                          }}
                        >
                          {row.id}
                        </Link>
                      ) : (
                        flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
            {paddingBottom > 0 && (
              <tr aria-hidden="true">
                <td
                  colSpan={columns.length}
                  style={{ height: paddingBottom }}
                />
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
