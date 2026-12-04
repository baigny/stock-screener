/// <reference types="vitest/jsdom" />

// Vitest 1 leaves Node's own storage global in place when it already exists.
// Use the current jsdom document's storage consistently across Node versions.
if (typeof jsdom !== "undefined")
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: jsdom.window.localStorage,
  });
