import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DataGrid from "../../../components/DataGrid/DataGrid";
import { generateMockStocks } from "../../../lib/mockDataGenerator";
import { useStockStore } from "../../../stores/stockStore";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const [seed] = generateMockStocks(1);
function stocks(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    ...seed,
    symbol: `TEST-${index + 1}`,
    marketCap: count - index,
  }));
}

beforeEach(() => {
  useStockStore.setState({
    selectedSymbol: null,
    sortConfig: null,
    watchlist: [],
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(396);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(800);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(396);
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(
    function scrollHeight(this: HTMLElement) {
      return (
        Number(
          this.querySelector("table")?.getAttribute("aria-rowcount") ?? 0,
        ) * 36
      );
    },
  );
  const original = Object.getOwnPropertyDescriptor(
    HTMLElement.prototype,
    "scrollTo",
  );
  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    value(this: HTMLElement, options: ScrollToOptions) {
      if (options.top === undefined || options.top === this.scrollTop) return;
      this.scrollTop = options.top;
      this.dispatchEvent(new Event("scroll"));
    },
  });
  return () => {
    if (original)
      Object.defineProperty(HTMLElement.prototype, "scrollTo", original);
    else Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  push.mockClear();
});

describe("advanced stock grid", () => {
  it.each([5000, 10000, 20000])(
    "keeps the rendered window small and reaches the last of %s stocks",
    (count) => {
      render(<DataGrid stocks={stocks(count)} />);
      const grid = screen.getByRole("grid");
      expect(grid.getAttribute("aria-rowcount")).toBe(String(count + 1));
      expect(within(grid).getAllByRole("row").length).toBeLessThanOrEqual(32);
      const input = screen.getByRole("spinbutton", { name: "Row number" });
      fireEvent.change(input, { target: { value: String(count) } });
      fireEvent.submit(input.closest("form")!);
      expect(
        within(grid).getByRole("link", { name: `TEST-${count}` }),
      ).toBeDefined();
      expect(within(grid).getAllByRole("row").length).toBeLessThanOrEqual(32);
    },
  );

  it("pins Symbol and lets a user pin and unpin another column", () => {
    render(<DataGrid stocks={stocks(50)} />);
    const symbol = screen.getByRole("columnheader", { name: "Symbol" });
    expect(symbol.style.position).toBe("sticky");
    fireEvent.contextMenu(screen.getByRole("button", { name: /^Sector$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Pin column left" }));
    const sectorOptions = screen.getByRole("button", {
      name: "Column options for Sector",
    });
    expect((sectorOptions.closest("th") as HTMLElement).style.left).toBe(
      "148px",
    );
    fireEvent.click(sectorOptions);
    fireEvent.click(screen.getByRole("button", { name: "Unpin column" }));
    expect((sectorOptions.closest("th") as HTMLElement).style.position).toBe(
      "",
    );
  });

  it("resizes the Symbol column with the keyboard", () => {
    render(<DataGrid stocks={stocks(50)} />);
    const resize = screen.getByRole("separator", {
      name: "Resize Symbol column",
    });
    const previous = Number(resize.getAttribute("aria-valuenow"));
    fireEvent.keyDown(resize, { key: "ArrowRight" });
    expect(resize.getAttribute("aria-valuenow")).toBe(String(previous + 10));
    fireEvent.keyDown(resize, { key: "ArrowLeft" });
    expect(resize.getAttribute("aria-valuenow")).toBe(String(previous));
  });

  it("moves the active cell and handles watchlist and detail shortcuts", () => {
    render(<DataGrid stocks={stocks(50)} />);
    const grid = screen.getByRole("grid");
    act(() => grid.focus());
    fireEvent.keyDown(grid, { key: "ArrowDown" });
    fireEvent.keyDown(grid, { key: "ArrowRight" });
    const active = grid.getAttribute("aria-activedescendant");
    expect(
      document.getElementById(active ?? "")?.getAttribute("aria-colindex"),
    ).toBe("2");
    fireEvent.keyDown(grid, { key: " " });
    expect(useStockStore.getState().watchlist).toEqual(["TEST-2"]);
    fireEvent.keyDown(grid, { key: "Enter" });
    expect(push).toHaveBeenCalledWith("/screener/TEST-2");
  });

  it("selects a stock when a non-symbol cell is clicked", () => {
    render(<DataGrid stocks={stocks(50)} />);
    const symbol = screen.getByRole("link", { name: "TEST-1" });
    const row = symbol.closest("tr") as HTMLTableRowElement;
    fireEvent.click(row.cells[1]);
    expect(useStockStore.getState().selectedSymbol).toBe("TEST-1");
    expect(push).toHaveBeenCalledOnce();
    expect(push).toHaveBeenCalledWith("/screener/TEST-1");
  });

  it("opens the inline chart from a symbol link without navigating", () => {
    const openChart = vi.fn(() => true);
    render(<DataGrid stocks={stocks(50)} onOpenStock={openChart} />);
    const link = screen.getByRole("link", { name: "TEST-1" });
    expect(fireEvent.click(link)).toBe(false);
    expect(openChart).toHaveBeenCalledWith("TEST-1");
    expect(push).not.toHaveBeenCalled();
  });
});
