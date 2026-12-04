import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import FeatureErrorBoundary from "../../../components/Layout/FeatureErrorBoundary";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("isolates a feature crash, reports it, and retries the feature", () => {
  const error = new Error("Simulated filter failure");
  let shouldFail = true;
  function Filters() {
    if (shouldFail) throw error;
    return <div>Filter controls restored</div>;
  }

  // React logs the expected render error even when a boundary handles it.
  vi.spyOn(console, "error").mockImplementation(() => {});
  const report = vi.fn();
  window.addEventListener("screener:feature-error", report);

  try {
    render(
      <>
        <FeatureErrorBoundary name="Filters">
          <Filters />
        </FeatureErrorBoundary>
        <FeatureErrorBoundary name="Stock grid">
          <div>Stock grid remains available</div>
        </FeatureErrorBoundary>
      </>,
    );

    expect(screen.getByRole("alert").textContent).toContain(
      "Filters could not load.",
    );
    expect(screen.getByText("Stock grid remains available")).toBeDefined();
    expect(report).toHaveBeenCalledOnce();
    expect(report.mock.calls[0][0].detail).toEqual({
      feature: "Filters",
      error,
      stack: expect.stringContaining("Filters"),
    });

    shouldFail = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Filter controls restored")).toBeDefined();
    expect(screen.getByText("Stock grid remains available")).toBeDefined();
  } finally {
    window.removeEventListener("screener:feature-error", report);
  }
});
