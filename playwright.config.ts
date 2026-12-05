// eslint-disable-next-line import/no-extraneous-dependencies -- Playwright only runs browser tests.
import { defineConfig } from "@playwright/test";

const url = "http://127.0.0.1:3000";

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: url, channel: "chrome" },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3000",
    url: `${url}/api/stocks?pageSize=1`,
    reuseExistingServer: false,
  },
});
