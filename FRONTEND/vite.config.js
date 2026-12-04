import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
server: {
  host: "0.0.0.0",
  port: 5196,
  allowedHosts: true,
  proxy: {
    "/api": {
      target: process.env.API_PROXY_TARGET || "http://127.0.0.1:9345",
      changeOrigin: true,
      secure: true,
    },
  },
},
  build: {
    sourcemap: true,
  },
});
