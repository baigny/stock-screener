import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StockDetailPage, {
  generateMetadata,
} from "../../../../app/screener/[symbol]/page";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

afterEach(cleanup);

describe("stock detail page", () => {
  it("shows the requested stock and links back to the screener", () => {
    const props = { params: { symbol: "SIM0001" } };
    render(<StockDetailPage {...props} />);
    expect(screen.getByRole("heading", { name: /^SIM0001/ })).toBeDefined();
    expect(
      screen
        .getByRole("link", { name: "Back to screener" })
        .getAttribute("href"),
    ).toBe("/screener");
    expect(generateMetadata(props).title).toMatch(/^SIM0001/);
  });

  it("returns the not-found route for an unknown stock", () => {
    const props = { params: { symbol: "UNKNOWN" } };
    expect(() => StockDetailPage(props)).toThrow("NEXT_NOT_FOUND");
    expect(generateMetadata(props).title).toBe("Stock details");
  });
});
