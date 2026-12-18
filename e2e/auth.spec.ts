import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { waitForVerificationPath } from "./mailpit";

// Parcours de session sur l'API AdonisJS (E6-02 à E6-04) : inscription, connexion,
// accès à l'espace protégé, déconnexion. Cookie de session httpOnly, aucune donnée de session
// dans le stockage du navigateur.
// Les emails (confirmation d'adresse) sont lus dans Mailpit (e2e/mailpit.ts).

const PASSWORD = "Motdepasse-e2e-1";

/** Ouvre une page et attend la fin du chargement, pour que React ait pris la main sur le formulaire. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

/** Crée un compte par l'API et confirme son adresse avec le lien reçu par email. */
async function createConfirmedAccount(page: Page, request: APIRequestContext) {
  const email = uniqueEmail();
  const created = await request.post("/api/v1/auth/signup", {
    data: { fullName: "Créateur E2E", email, password: PASSWORD, passwordConfirmation: PASSWORD },
  });
  expect(created.status()).toBe(201);
  await open(page, await waitForVerificationPath(request, email));
  await expect(page.getByRole("heading", { name: "Adresse email confirmée" })).toBeVisible();
  return email;
}

function uniqueEmail() {
  return `e2e-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`;
}

test("connexion, espace protégé, puis déconnexion", async ({ page, request }) => {
  const email = await createConfirmedAccount(page, request);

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

// Un seul compte pour tout le parcours d'inscription : l'API limite les inscriptions à 5 par
// heure et par IP (E2-05), et tous les tests passent par la même IP derrière le relais.
test("inscription, connexion refusée avant confirmation, lien à usage unique, puis connexion", async ({
  page,
  request,
}) => {
  const email = uniqueEmail();
  await open(page, "/auth");
  await page.getByRole("tab", { name: "Inscription" }).click();
  await page.locator("#name-signup").fill("Créateur E2E");
  await page.locator("#email-signup").fill(email);
  await page.locator("#pwd-signup").fill(PASSWORD);
  await page.locator("#pwd-signup-confirm").fill(PASSWORD);
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page.getByText("Compte créé. Vérifiez votre boîte mail")).toBeVisible();
  await expect(page).toHaveURL(/\/auth$/);

  // Adresse non confirmée : connexion refusée, sans session.
  await page.getByRole("tab", { name: "Connexion" }).click();
  await page.locator("#email-login").fill(email);
  await page.locator("#pwd-login").fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(
    page.getByText("Votre adresse email n'est pas encore confirmée. Consultez votre boîte mail."),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/auth$/);
  expect((await page.request.get("/api/v1/account/profile")).status()).toBe(401);

  const link = await waitForVerificationPath(request, email);
  await open(page, link);
  await expect(page.getByRole("heading", { name: "Adresse email confirmée" })).toBeVisible();
  // Aucune session ouverte par la confirmation.
  expect((await page.request.get("/api/v1/account/profile")).status()).toBe(401);

  // Le même lien ne sert qu'une fois.
  await open(page, link);
  await expect(page.getByRole("heading", { name: "Lien invalide ou expiré" })).toBeVisible();
  await expect(
    page.getByText("Ce lien de confirmation est invalide ou a expiré. Demandez-en un nouveau."),
  ).toBeVisible();

  await page.getByRole("link", { name: "Retour à la connexion" }).click();
  await expect(page).toHaveURL(/\/auth$/);
  await page.waitForLoadState("networkidle");
  await page.locator("#email-login").fill(email);
  await page.locator("#pwd-login").fill(PASSWORD);
  await page.getByRole("button", { name: "Se connecter" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});

test("lien invalide : renvoi d'un nouveau lien, qui fonctionne", async ({ page, request }) => {
  const email = uniqueEmail();
  const created = await request.post("/api/v1/auth/signup", {
    data: { fullName: null, email, password: PASSWORD, passwordConfirmation: PASSWORD },
  });
  expect(created.status()).toBe(201);
  const firstLink = await waitForVerificationPath(request, email);

  await open(page, "/auth/verify?token=" + "x".repeat(43));
  await expect(page.getByRole("heading", { name: "Lien invalide ou expiré" })).toBeVisible();
  await page.locator("#email-resend").fill(email);
  await page.getByRole("button", { name: "Renvoyer le lien" }).click();
  await expect(page.getByText("un nouveau lien vient d'être envoyé")).toBeVisible();

  // Seul le dernier lien émis est valable.
  let secondLink = firstLink;
  for (let i = 0; i < 40 && secondLink === firstLink; i++) {
    await page.waitForTimeout(500);
    secondLink = await waitForVerificationPath(request, email);
  }
  expect(secondLink).not.toBe(firstLink);
  await open(page, firstLink);
  await expect(page.getByRole("heading", { name: "Lien invalide ou expiré" })).toBeVisible();
  await open(page, secondLink);
  await expect(page.getByRole("heading", { name: "Adresse email confirmée" })).toBeVisible();
});

test("Google sans identifiants côté API : retour sur /auth avec le message d'échec", async ({
  page,
}) => {
  // En dev et en CI, l'API n'a pas d'identifiants Google : /auth?error=google_unavailable.
  await open(page, "/auth");
  await page.getByRole("button", { name: "Continuer avec Google" }).click();
  await expect(page).toHaveURL(/\/auth\?error=google_unavailable$/);
  await expect(page.getByText("Échec de la connexion Google")).toBeVisible();
});
