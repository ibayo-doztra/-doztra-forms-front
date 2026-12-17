import { expect, test } from "@playwright/test";

// Parcours de base, à enrichir à chaque lot du backlog (un parcours par écran rebranché,
// cf. parcours d'acceptation du PRD §13 et ticket E6-12).

test.describe("pages publiques", () => {
  test("la page Confiance & sécurité s'affiche", async ({ page }) => {
    await page.goto("/trust");
    await expect(page).toHaveTitle("Confiance & sécurité — Doztra Forms");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("la page de connexion s'affiche", async ({ page }) => {
    await page.goto("/auth");
    await expect(page).toHaveTitle("Connexion — Doztra Forms");
  });

  test("une adresse inconnue affiche la page 404", async ({ page }) => {
    await page.goto("/cette-page-n-existe-pas");
    await expect(page.getByRole("heading", { name: "404" })).toBeVisible();
  });
});

test.describe("session", () => {
  test("un visiteur non connecté est renvoyé vers /auth", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/auth(\?|$)/);
  });
});

test.describe("API sur la même origine", () => {
  test("l'API répond derrière le relais du site", async ({ request }) => {
    const res = await request.get("/api/v1/health");
    expect(res.status()).toBe(200);
  });

  test("sans session, le profil répond 401 avec un message en français", async ({ request }) => {
    const res = await request.get("/api/v1/account/profile", {
      headers: { Accept: "application/json" },
    });
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.errors[0].message).toBe("Vous devez être connecté pour continuer.");
  });

  // verify_origin arrive avec la PR #6 de l'API (E0-06), pas encore sur develop : retirer le
  // fixme dès sa fusion.
  test.fixme("une écriture venant d'une autre origine est refusée", async ({ request }) => {
    const res = await request.post("/api/v1/auth/login", {
      headers: { Origin: "https://site-malveillant.example", Accept: "application/json" },
      data: { email: "x@example.com", password: "motdepasse" },
    });
    expect(res.status()).toBe(403);
    const body = await res.json();
    expect(body.errors[0].message).toBe("Vous n'avez pas accès à cette ressource.");
  });
});
