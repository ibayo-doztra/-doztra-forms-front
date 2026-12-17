import { describe, it, expect } from "vitest";
import { Route } from "../index";

describe("route /", () => {
  it("expose un component pour éviter l'erreur de match SPA pendant l'hydratation", () => {
    expect(Route.options.component).toBeDefined();
    expect(typeof Route.options.component).toBe("function");
  });

  it("redirige vers /dashboard via beforeLoad", () => {
    expect(Route.options.beforeLoad).toBeDefined();
    let thrown: unknown;
    try {
      // @ts-expect-error - on n'a pas besoin du contexte complet pour ce test
      Route.options.beforeLoad!({});
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeDefined();
    // L'objet jeté par redirect() de TanStack contient les options de redirection
    expect(JSON.stringify(thrown)).toContain("/dashboard");
  });
});
