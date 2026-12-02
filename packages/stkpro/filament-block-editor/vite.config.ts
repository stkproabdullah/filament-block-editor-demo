import { fileURLToPath, URL } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const src = fileURLToPath(new URL("./resources/js/editor/src", import.meta.url));

/**
 * Library mode: React dahil tek dosya.
 *   resources/dist/block-editor.js   (IIFE, window.StkBlockEditor)
 *   resources/dist/block-editor.css
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // nextpress tsconfig paths: "@/*" → src/*, bare "cn" → src/ui/lib/cn.ts
      { find: /^@\//, replacement: `${src}/` },
      { find: /^cn$/, replacement: `${src}/ui/lib/cn.ts` },
    ],
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    outDir: "resources/dist",
    emptyOutDir: false,
    sourcemap: false,
    lib: {
      entry: `${src}/main.tsx`,
      name: "StkBlockEditorBundle",
      formats: ["iife"],
      fileName: () => "block-editor.js",
      cssFileName: "block-editor",
    },
  },
});
