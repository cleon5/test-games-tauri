import { defineConfig } from "vite";

export default defineConfig({
  clearScreen: false,
  server: { port: 1439, strictPort: true, watch: { ignored: ["**/src-tauri/**"] } },
});
