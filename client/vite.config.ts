import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/** Backend port (must match `PORT` when you run the Nest server). Default 3000. */
const apiPort = process.env.VITE_API_PORT ?? "3000";
const apiTarget = `http://127.0.0.1:${apiPort}`;

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: [],
  },
  server: {
    port: 5000,
    proxy: {
      "/api": {
        target: apiTarget,
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
