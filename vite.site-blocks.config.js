import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * Site bileşeni görünümleri: editör çekirdeğinden ayrı, küçük bir bundle.
 *   public/js/site-blocks/site-blocks.js  + site-blocks.css
 * React dahil edilmez; editör bundle'ının paylaştığı örnek kullanılır.
 */
export default defineConfig({
  plugins: [react()],
  // Çıktı public/ içinde: public/ klasörünün kendisi kopyalanmamalı.
  publicDir: false,
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    outDir: "public/js/site-blocks",
    emptyOutDir: true,
    lib: {
      entry: "resources/js/site-blocks/index.jsx",
      name: "StkSiteBlocks",
      formats: ["iife"],
      fileName: () => "site-blocks.js",
      cssFileName: "site-blocks",
    },
    rollupOptions: {
      external: ["react", "react/jsx-runtime"],
      output: {
        globals: {
          react: "StkBlockEditor.React",
          "react/jsx-runtime": "StkBlockEditor.jsxRuntime",
        },
      },
    },
  },
});
