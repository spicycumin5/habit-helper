import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    environment: "node",
    env: {
      // Tests must never touch the real data/app.db file.
      DATABASE_PATH: ":memory:",
    },
  },
});
