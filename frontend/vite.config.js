import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "url";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@shared": fileURLToPath(new URL("../shared", import.meta.url))
    },
  },
  server: {
    port: 5173,
     fs: {
      allow: [".."], // 🔹 important: allows Vite to import from parent folder
    },
    proxy: {
      "/api": "http://localhost:5000",
    },
  },
});
