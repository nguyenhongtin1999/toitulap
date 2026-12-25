import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { LAUNCH_GUARD } from "../lib/launch-guard";

// Đoạn mã canh lúc mở app nằm ngay trong trang, trước mọi tệp phải tải. Chỉ giữ một nơi là lib/launch-guard.ts.
const launchGuard = { name: "launch-guard", transformIndexHtml: { order: "pre" as const, handler: (html: string) => html.replace("<!-- launch-guard -->", () => `<script>${LAUNCH_GUARD}</script>`) } };

// Static guest-mode build of the web app for GitHub Pages (no server, no Android wrapper).
export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: "./",
  publicDir: "../public",
  plugins: [react(), launchGuard],
  resolve: {
    alias: { "next/image": fileURLToPath(new URL("../mobile/shims/image.tsx", import.meta.url)) },
    dedupe: ["react", "react-dom"],
  },
  build: { outDir: "dist", emptyOutDir: true, target: "es2022", assetsInlineLimit: 0 },
});
