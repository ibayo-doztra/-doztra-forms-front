import { expect, test, type Page } from "@playwright/test";

// Parcours de session sur l'API AdonisJS (E6-02 à E6-04) : inscription, connexion,
// accès à l'espace protégé, déconnexion. Cookie de session httpOnly, aucune donnée de session
// dans le stockage du navigateur.
// Quand la confirmation d'email sera exigée (E2-01/E2-02), créer le compte confirmé autrement.

const PASSWORD = "Motdepasse-e2e-1";

/** Ouvre une page et attend la fin du chargement, pour que React ait pris la main sur le formulaire. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

function uniqueEmail() {
  return `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

test("inscription depuis la page /auth", async ({ page }) => {
  await open(page, "/auth");
  await page.getByRole("tab", { name: "Inscription" }).click();
  await page.locator("#name-signup").fill("Créateur E2E");
  await page.locator("#email-signup").fill(uniqueEmail());
  await page.locator("#pwd-signup").fill(PASSWORD);
  await page.locator("#pwd-signup-confirm").fill(PASSWORD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByText("Compte créé. Vérifiez votre boîte mail")).toBeVisible();
  await expect(page).toHaveURL(/\/auth$/);
});

test("connexion, espace protégé, puis déconnexion", async ({ page, request }) => {
  const email = uniqueEmail();
  const created = await request.post("/api/v1/auth/signup", {
    data: { fullName: "Créateur E2E", email, password: PASSWORD, passwordConfirmation: PASSWORD },
  });
  expect(created.status()).toBe(201);

  await open(page, "/auth");
  await page.locator("#email-login").fill(email);
  await page.locator("#pwd-login").fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);

  // Session par cookie httpOnly : illisible en JavaScript, rien dans le stockage.
  const cookies = await page.context().cookies();
  const session = cookies.find((c) => c.name === "doztra-session");
  expect(session?.httpOnly).toBe(true);
  expect(await page.evaluate(() => document.cookie)).not.toContain("doztra-session");
  expect(await page.evaluate(() => Object.keys(localStorage))).not.toContainEqual(
    expect.stringMatching(/token|session|auth/i),
  );

  const profile = await page.request.get("/api/v1/account/profile");
  expect(profile.status()).toBe(200);
  expect((await profile.json()).data.email).toBe(email);

  await page.getByRole("button", { name: "Se déconnecter" }).first().click();
  await expect(page).toHaveURL(/\/$/);
  expect((await page.request.get("/api/v1/account/profile")).status()).toBe(401);

  // Revenir sur une page protégée renvoie vers /auth.
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/auth(\?|$)/);
});

test("identifiants incorrects : message de l'API affiché", async ({ page }) => {
  await open(page, "/auth");
  await page.locator("#email-login").fill(uniqueEmail());
  await page.locator("#pwd-login").fill("Mauvais-mot-de-passe-1");
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page.getByText("Email ou mot de passe incorrect.")).toBeVisible();
  await expect(page).toHaveURL(/\/auth$/);
});
