import { describe, expect, it } from "vitest";
import { moveGridPosition } from "../../lib/gridNavigation";

describe("grid navigation", () => {
  const origin = { row: 12, column: 2 };

  it.each([
    ["ArrowUp", 11, 2],
    ["ArrowDown", 13, 2],
    ["ArrowLeft", 12, 1],
    ["ArrowRight", 12, 3],
    ["Home", 0, 2],
    ["End", 4999, 2],
    ["PageUp", 2, 2],
    ["PageDown", 22, 2],
  ])("moves with %s", (key, row, column) => {
    expect(moveGridPosition(origin, key, 5000, 4, 10)).toEqual({ row, column });
  });

  it("clamps movement at each boundary", () => {
    expect(
      moveGridPosition({ row: 0, column: 0 }, "ArrowUp", 10, 4, 6)?.row,
    ).toBe(0);
    expect(
      moveGridPosition({ row: 0, column: 0 }, "ArrowLeft", 10, 4, 6)?.column,
    ).toBe(0);
    expect(
      moveGridPosition({ row: 9, column: 3 }, "PageDown", 10, 4, 6)?.row,
    ).toBe(9);
    expect(
      moveGridPosition({ row: 9, column: 3 }, "ArrowRight", 10, 4, 6)?.column,
    ).toBe(3);
  });

  it("leaves Tab available for native focus navigation", () => {
    expect(moveGridPosition(origin, "Tab", 5000, 4, 10)).toBeUndefined();
  });
});
