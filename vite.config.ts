import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: "./", // relative paths, so it works in any folder, e.g. on GitHub Pages
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: { globPatterns: ["**/*.{js,css,html,svg,png,woff2}"] },
      manifest: {
        name: "Wortspiel",
        short_name: "Wortspiel",
        description: "A German A2 and B1 vocabulary game",
        lang: "en",
        display: "standalone",
        start_url: "./",
        scope: "./",
        background_color: "#ffdf1b",
        theme_color: "#ffdf1b",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
});
