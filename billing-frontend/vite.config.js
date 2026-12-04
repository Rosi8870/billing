import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["softgenz-logo.png", "softgenz-poster.jpg"],
      manifest: {
        name: "SoftGenz - POS & Billing",
        short_name: "SoftGenz",
        description: "Offline-capable POS, inventory, barcode & GST billing suite",
        theme_color: "#09090b",
        background_color: "#09090b",
        display: "standalone",
        start_url: "/",
        icons: [
          {
            src: "/softgenz-logo.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico}"],
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.pathname.startsWith("/api/products") ||
              url.pathname.startsWith("/api/customers") ||
              url.pathname.startsWith("/api/settings"),
            handler: "NetworkFirst",
            options: {
              cacheName: "pos-api-cache",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24,
              },
            },
          },
        ],
      },
    }),
  ],
});
