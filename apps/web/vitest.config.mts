import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// fileURLToPath (not URL.pathname): works when the path contains spaces or non-ASCII characters.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["test/**/*.test.ts"], setupFiles: ["fake-indexeddb/auto"] },
});
