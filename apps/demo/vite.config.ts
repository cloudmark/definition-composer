import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@definition-composer/core": path.resolve(__dirname, "../../packages/authoring-core/src/index.ts"),
      "@definition-composer/react": path.resolve(
        __dirname,
        "../../packages/authoring-react/src/index.ts",
      ),
    },
  },
});
