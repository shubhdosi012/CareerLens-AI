import path from "node:path";
import react from "@vitejs/plugin-react";
import dotenv from "dotenv";
import { defineConfig, type Plugin } from "vite";
import { createApiApp } from "./server/app";

function careerLensApiPlugin(): Plugin {
  return {
    name: "careerlens-api-middleware",
    configureServer(server) {
      dotenv.config();
      const apiApp = createApiApp();
      server.middlewares.use(apiApp);
    },
  };
}

export default defineConfig({
  plugins: [react(), careerLensApiPlugin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  optimizeDeps: {
    exclude: ["lucide-react"],
  },
});
