import { expect, it, vi } from "vitest";
import HomePage from "../../app/page";

const { redirect } = vi.hoisted(() => ({ redirect: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));

it("redirects the home page to the stock screener", () => {
  HomePage();
  expect(redirect).toHaveBeenCalledWith("/screener");
});
