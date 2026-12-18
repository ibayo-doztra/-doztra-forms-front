import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TuyauHTTPError } from "@tuyau/core/client";

const publicForms = { show: vi.fn(), responses: { store: vi.fn() } };

vi.mock("../client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../client")>()),
  client: { api: { public: { forms: publicForms } } },
}));
vi.mock("../visitor-ip", () => ({
  visitorForwardingHeaders: async () => ({ "x-forwarded-for": "203.0.113.7, 127.0.0.1" }),
}));

const { getPublicForm, submitResponse, waitMinFillDelay, MIN_FILL_DELAY_MS } =
  await import("../public-forms");

const FORM_ID = "6f1c0a52-0000-4000-8000-000000000001";

function httpError(status: number, message: string) {
  const body = { errors: [{ message }] };
  const kyError = Object.assign(new Error(`HTTP ${status}`), {
    response: new Response(JSON.stringify(body), { status }),
    request: new Request("http://localhost/api/v1/public/forms/x"),
    options: {},
  });
  return new TuyauHTTPError(kyError as never, body);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("getPublicForm", () => {
  it("transmet l'adresse du visiteur (limites de débit par IP)", async () => {
    publicForms.show.mockResolvedValue({ data: { id: FORM_ID, title: "T" } });
    expect(await getPublicForm(FORM_ID)).toEqual({ id: FORM_ID, title: "T" });
    expect(publicForms.show).toHaveBeenCalledWith({
      params: { id: FORM_ID },
      headers: { "x-forwarded-for": "203.0.113.7, 127.0.0.1" },
    });
  });

  it("renvoie null pour un formulaire inconnu ou non publié", async () => {
    publicForms.show.mockRejectedValue(httpError(404, "Ressource introuvable."));
    expect(await getPublicForm(FORM_ID)).toBeNull();
  });

  it("laisse passer les autres erreurs (429, réseau…)", async () => {
    publicForms.show.mockRejectedValue(
      httpError(429, "Trop de tentatives. Patientez quelques minutes avant de réessayer."),
    );
    await expect(getPublicForm(FORM_ID)).rejects.toMatchObject({ status: 429 });
  });
});

describe("submitResponse", () => {
  it("envoie les données, le jeton et le champ leurre vide", async () => {
    publicForms.responses.store.mockResolvedValue({
      data: { confirmationMessage: "Merci", redirectUrl: null },
    });
    await submitResponse({
      formId: FORM_ID,
      data: { f1: "Alice" },
      password: "secret",
      submissionToken: "jeton",
      website: "",
    });
    expect(publicForms.responses.store).toHaveBeenCalledWith({
      params: { id: FORM_ID },
      body: { data: { f1: "Alice" }, password: "secret", submissionToken: "jeton", website: "" },
    });
  });

  it("garde le message français d'un refus", async () => {
    publicForms.responses.store.mockRejectedValue(httpError(403, "Mot de passe incorrect."));
    await expect(
      submitResponse({ formId: FORM_ID, data: {}, submissionToken: "j", website: "" }),
    ).rejects.toMatchObject({ status: 403, message: "Mot de passe incorrect." });
  });
});

describe("waitMinFillDelay", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("attend le reste du délai minimal depuis la réception du jeton", async () => {
    let done = false;
    void waitMinFillDelay(1_000, 2_000).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(MIN_FILL_DELAY_MS - 1_000 - 1);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(done).toBe(true);
  });

  it("n'attend pas quand le délai est déjà écoulé", async () => {
    let done = false;
    void waitMinFillDelay(0, MIN_FILL_DELAY_MS + 10).then(() => (done = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toBe(true);
  });
});
