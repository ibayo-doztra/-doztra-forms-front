import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    globals: true,
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    // `forms.$id.test.tsx` est une page (route /forms/:id/test), pas un fichier de test :
    // les tests des routes vivent dans src/routes/__tests__/.
    exclude: [
      "**/node_modules/**",
      "src/routes/*.test.tsx",
      "src/routes/_authenticated/*.test.tsx",
    ],
  },
});
