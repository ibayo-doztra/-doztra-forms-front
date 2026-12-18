import { beforeEach, describe, expect, it, vi } from "vitest";
import { TuyauHTTPError } from "@tuyau/core/client";

const branding = { store: vi.fn(), destroy: vi.fn() };

vi.mock("../client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../client")>()),
  client: { api: { forms: { branding } } },
}));

const { uploadBranding, removeBranding } = await import("../branding");
const { ApiError } = await import("../client");

const FORM_ID = "6f1c0a52-0000-4000-8000-000000000001";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("logo et couverture", () => {
  it("envoie le fichier et renvoie le chemin et l'URL d'affichage", async () => {
    branding.store.mockResolvedValue({
      data: { kind: "logo", path: "u/f/logo-1.png", url: "/uploads/u/f/logo-1.png" },
    });
    const file = new File(["png"], "logo.png", { type: "image/png" });

    expect(await uploadBranding(FORM_ID, "logo", file)).toEqual({
      path: "u/f/logo-1.png",
      url: "/uploads/u/f/logo-1.png",
    });
    expect(branding.store).toHaveBeenCalledWith({
      params: { id: FORM_ID, kind: "logo" },
      body: { file },
    });
  });

  it("retire une image", async () => {
    branding.destroy.mockResolvedValue(undefined);
    await removeBranding(FORM_ID, "background");
    expect(branding.destroy).toHaveBeenCalledWith({
      params: { id: FORM_ID, kind: "background" },
    });
  });

  it("une image refusée donne le message français de l'API", async () => {
    const message =
      "Image invalide : PNG, JPEG, WebP ou SVG uniquement, 2 Mo pour un logo, 4 Mo pour une couverture.";
    const body = { errors: [{ message }] };
    const kyError = Object.assign(new Error("HTTP 422"), {
      response: new Response(JSON.stringify(body), { status: 422 }),
      request: new Request("http://localhost/api/v1/forms/x/branding/logo"),
      options: {},
    });
    branding.store.mockRejectedValue(new TuyauHTTPError(kyError as never, body));

    const error = await uploadBranding(FORM_ID, "logo", new File(["x"], "x.gif")).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 422, message });
  });
});
