import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  ChangeCell,
  MarketCapCell,
  PriceCell,
  RSICell,
  VolumeCell,
} from "../../../components/DataGrid/StockCells";

afterEach(cleanup);

describe("stock cell formatting", () => {
  it("formats rupee prices with Indian grouping and two fraction digits", () => {
    render(<PriceCell value={123456.5} />);
    expect(screen.getByText("\u20B91,23,456.50")).toBeDefined();
  });

  it.each([
    [12000000, "1.2Cr"],
    [4500000, "45L"],
    [8000, "8K"],
    [999, "999"],
  ])("formats volume %s", (value, text) => {
    render(<VolumeCell value={value} />);
    expect(screen.getByText(text)).toBeDefined();
  });

  it("uses crores for market capitalization", () => {
    render(<MarketCapCell value={120001.25} />);
    expect(screen.getByText("1,20,001.25 Cr")).toBeDefined();
  });

  it.each([
    [1.5, "1.50%", "text-green-700", "\u2191"],
    [-1.5, "-1.50%", "text-red-700", "\u2193"],
  ])(
    "communicates the direction of a change of %s",
    (value, text, color, arrow) => {
      const { container } = render(<ChangeCell value={value} percent />);
      expect(screen.getByText(text).classList.contains(color)).toBe(true);
      expect(container.textContent).toContain(arrow);
    },
  );

  it.each([
    [29, "bg-green-100"],
    [30, "bg-yellow-100"],
    [70, "bg-yellow-100"],
    [71, "bg-red-100"],
  ])("formats RSI at %s using the specified band", (value, color) => {
    render(<RSICell value={value} />);
    expect(screen.getByText(value.toFixed(2)).classList.contains(color)).toBe(
      true,
    );
  });
});
