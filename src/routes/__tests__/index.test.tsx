import { describe, it, expect } from "vitest";
import { Route } from "../index";

describe("route /", () => {
  it("expose un component pour éviter l'erreur de match SPA pendant l'hydratation", () => {
    expect(Route.options.component).toBeDefined();
    expect(typeof Route.options.component).toBe("function");
  });

  // La redirection d'un utilisateur connecté vers /dashboard se fait dans le navigateur
  // (useAuth, GET /account/profile) : le rendu serveur n'a pas la session. Elle est couverte
  // par les tests de session (src/lib/api/__tests__/use-auth.test.ts) et par l'e2e.
  it("n'a pas de garde serveur : la page d'accueil reste publique au rendu serveur", () => {
    expect(Route.options.beforeLoad).toBeUndefined();
  });
});
