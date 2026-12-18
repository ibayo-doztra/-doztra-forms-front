import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

export default defineConfig({
  server: { port: 8080 },
  plugins: [
    tsConfigPaths(),
    tanstackStart({
      // Point d'entrée serveur : src/server.ts (enveloppe d'erreurs du rendu serveur).
      server: { entry: "server" },
    }),
    // Build Node (VPS) : sortie dans .output/, lancée par `node .output/server/index.mjs`.
    nitro({
      preset: "node-server",
      // Relais de dev vers l'API AdonisJS (PRD D14) : le navigateur appelle /api/v1/... sur la
      // même origine que le site, donc ni CORS ni cookie tiers. Passe par Nitro et non par
      // `server.proxy` de Vite, que l'intergiciel de Nitro court-circuite. `xfwd` transmet
      // l'adresse du visiteur ; `changeOrigin: false` garde Host et Origin du site pour le
      // contrôle d'origine de l'API. En production, c'est le relais du serveur qui s'en charge.
      // `/uploads/**` : logos et images de couverture, servis par l'API sur la même origine.
      devProxy: {
        "/api/**": {
          target: process.env.API_URL ?? "http://localhost:3333",
          changeOrigin: false,
          xfwd: true,
        },
        "/uploads/**": {
          target: process.env.API_URL ?? "http://localhost:3333",
          changeOrigin: false,
          xfwd: true,
        },
      },
    }),
    viteReact(),
    tailwindcss(),
  ],
});
