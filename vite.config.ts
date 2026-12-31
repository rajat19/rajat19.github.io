import { defineConfig } from "vite";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: './',
  server: {
    host: "::",
    port: 8080,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: 'dist',
    // two pages: the site at / and the previous design at /v1/ (public/v2/ redirects old /v2/ links to /)
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, "index.html"),
        v1: path.resolve(__dirname, "v1/index.html"),
      },
    },
  },
}));
