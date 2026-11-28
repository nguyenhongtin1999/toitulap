import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

// Static guest-mode build of the web app for GitHub Pages (no server, no Android wrapper).
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: "./",
  publicDir: "../public",
  plugins: [react()],
  resolve: {
    alias: { "next/image": fileURLToPath(new URL("../mobile/shims/image.tsx", import.meta.url)) },
    dedupe: ["react", "react-dom"],
  },
  build: { outDir: "dist", emptyOutDir: true, target: "es2022", assetsInlineLimit: 0 },
});
