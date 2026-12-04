// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import RootLayout, { metadata } from "../../app/layout";

it("renders the document language, page metadata, and route content", () => {
  const html = renderToStaticMarkup(
    <RootLayout>
      <main>Stock results</main>
    </RootLayout>,
  );

  expect(metadata.title).toBe("Stock Screener");
  expect(html).toMatch(/^<html lang="en-IN"><body[^>]*>/);
  expect(html).toContain("<main>Stock results</main>");
});
