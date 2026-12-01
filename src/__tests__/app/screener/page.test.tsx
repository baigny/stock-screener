import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import ScreenerPage from "../../../app/screener/page";

test("renders the screener heading", () => {
  render(<ScreenerPage />);

  expect(screen.getByRole("heading", { name: "Stock Screener" })).toBeDefined();
});
