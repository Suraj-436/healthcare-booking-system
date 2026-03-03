import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Proxy API calls to the FastAPI backend in dev — avoids CORS issues.
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
  // Expose env vars prefixed with VITE_ to the client bundle.
  // Note: Vite uses VITE_ prefix (not REACT_APP_) — we alias the two
  // inside src/utils/env.js so the rest of the codebase stays portable.
  envPrefix: "VITE_",
});
