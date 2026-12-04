import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import useGridColumnVisibility from "../../hooks/useGridColumnVisibility";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("reacts to tablet and mobile breakpoint changes and unsubscribes", () => {
  let width = 1366;
  const subscriptions = new EventTarget();
  const remove = vi.spyOn(subscriptions, "removeEventListener");
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: width <= (query.includes("767") ? 767 : 1279),
    addEventListener: (type: string, listener: EventListener) =>
      subscriptions.addEventListener(type, listener),
    removeEventListener: (type: string, listener: EventListener) =>
      subscriptions.removeEventListener(type, listener),
  }));
  const { result, unmount } = renderHook(() =>
    useGridColumnVisibility(["symbol", "companyName", "lastPrice", "atr"]),
  );
  expect(result.current).toEqual({});
  act(() => {
    width = 1024;
    subscriptions.dispatchEvent(new Event("change"));
  });
  expect(result.current).toEqual({
    symbol: true,
    companyName: true,
    lastPrice: true,
    atr: false,
  });
  act(() => {
    width = 390;
    subscriptions.dispatchEvent(new Event("change"));
  });
  expect(result.current).toEqual({
    symbol: true,
    companyName: false,
    lastPrice: true,
    atr: false,
  });
  unmount();
  expect(remove).toHaveBeenCalledTimes(2);
});
