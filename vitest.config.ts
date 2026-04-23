import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: [
      "packages/**/*.test.ts",
      "packages/**/*.test.tsx",
      "apps/**/*.test.ts",
      "apps/**/*.test.tsx",
    ],
  },
  resolve: {
    alias: {
      "@definition-composer/core": path.resolve(__dirname, "./packages/authoring-core/src/index.ts"),
      "@definition-composer/react": path.resolve(__dirname, "./packages/authoring-react/src/index.ts"),
    },
  },
});
