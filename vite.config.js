import { defineConfig, loadEnv } from "vite";
import path from "path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    root: path.resolve(__dirname, "src/client"),
    server: {
      port: 5173,
      proxy: {
        "/api": env.VITE_API_BASE_URL || "http://localhost:8787",
        "/generated": env.VITE_API_BASE_URL || "http://localhost:8787"
      }
    },
    build: {
      outDir: path.resolve(__dirname, "dist/client"),
      emptyOutDir: true
    }
  };
});