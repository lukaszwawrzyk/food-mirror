import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import path from "path";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const zodV4CorePath = require.resolve("zod/v4/core");

// https://vitejs.dev/config/
export default defineConfig(({ mode: _mode }) => {
  const backendProxy = process.env.BACKEND_URL || "http://localhost:8020";
  return {
    base: "/",
    plugins: [
      // tanstackRouter({
      //   target: "react",
      //   autoCodeSplitting: true,
      // }),
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        "@": path.resolve(process.cwd(), "./src"),
        "zod/v4/core": zodV4CorePath,
      },
    },
    server: {
      proxy: {
        "/api": {
          target: backendProxy,
          changeOrigin: true,
          secure: false,
          ws: true,
        },
      },
    },
    test: {
      globals: true,
      css: true,
      environment: "jsdom",
      reporters: ["verbose"],
    },
  };
});
