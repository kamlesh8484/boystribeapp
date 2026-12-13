import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves the website from /boystribeapp/, while Capacitor's
  // Android WebView serves bundled files from the local root.
  base: process.env.VITE_BASE_PATH || "/",
});
