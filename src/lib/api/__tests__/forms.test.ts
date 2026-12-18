import { beforeEach, describe, expect, it, vi } from "vitest";
import { TuyauHTTPError } from "@tuyau/core/client";

const api = {
  forms: {
    index: vi.fn(),
    show: vi.fn(),
    store: vi.fn(),
    storeFromTemplate: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    destroy: vi.fn(),
    responses: { index: vi.fn() },
  },
  dashboard: { stats: vi.fn() },
};

vi.mock("../client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../client")>()),
  client: { api },
}));

const forms = await import("../forms");
const { ApiError } = await import("../client");

const FORM_ID = "6f1c0a52-0000-4000-8000-000000000001";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("listMyForms", () => {
  it("garde les anciennes clés lues par les écrans (snake_case)", async () => {
    api.forms.index.mockResolvedValue({
      data: [
        {
          id: FORM_ID,
          title: "Inscription",
          description: "<p>Bonjour</p>",
          status: "published",
          responseCount: 3,
          createdAt: "2026-12-01T10:00:00.000Z",
          updatedAt: "2026-12-02T10:00:00.000Z",
        },
      ],
    });

    expect(await forms.listMyForms()).toEqual([
      {
        id: FORM_ID,
        title: "Inscription",
        description: "<p>Bonjour</p>",
        status: "published",
        response_count: 3,
        created_at: "2026-12-01T10:00:00.000Z",
        updated_at: "2026-12-02T10:00:00.000Z",
      },
    ]);
  });
});

describe("listResponses", () => {
  it("charge toutes les pages, 100 par 100, dans l'ordre de l'API", async () => {
    const response = (n: number) => ({
      id: `r${n}`,
      data: { f1: `valeur ${n}` },
      submittedAt: `2026-12-0${n}T10:00:00.000Z`,
    });
    api.forms.responses.index
      .mockResolvedValueOnce({ data: [response(3), response(2)], metadata: { lastPage: 2 } })
      .mockResolvedValueOnce({ data: [response(1)], metadata: { lastPage: 2 } });

    const rows = await forms.listResponses(FORM_ID);

    expect(rows.map((r) => r.id)).toEqual(["r3", "r2", "r1"]);
    expect(rows[0]).toEqual({
      id: "r3",
      data: { f1: "valeur 3" },
      submitted_at: "2026-12-03T10:00:00.000Z",
    });
    expect(api.forms.responses.index).toHaveBeenNthCalledWith(1, {
      params: { id: FORM_ID },
      query: { page: 1, perPage: 100 },
    });
    expect(api.forms.responses.index).toHaveBeenNthCalledWith(2, {
      params: { id: FORM_ID },
      query: { page: 2, perPage: 100 },
    });
  });

  it("s'arrête à la première page quand il n'y a aucune réponse", async () => {
    api.forms.responses.index.mockResolvedValue({ data: [], metadata: { lastPage: 1 } });
    expect(await forms.listResponses(FORM_ID)).toEqual([]);
    expect(api.forms.responses.index).toHaveBeenCalledTimes(1);
  });
});

describe("écritures", () => {
  it("saveForm envoie l'id dans l'URL et le reste dans le corps", async () => {
    api.forms.update.mockResolvedValue({ data: { id: FORM_ID } });
    const schema = { fields: [] };
    await forms.saveForm({ id: FORM_ID, title: "T", description: "", schema } as never);
    expect(api.forms.update).toHaveBeenCalledWith({
      params: { id: FORM_ID },
      body: { title: "T", description: "", schema },
    });
  });

  it("setFormStatus, deleteForm et createFormFromTemplate appellent la bonne route", async () => {
    api.forms.updateStatus.mockResolvedValue({ data: { id: FORM_ID, status: "published" } });
    api.forms.destroy.mockResolvedValue(undefined);
    api.forms.storeFromTemplate.mockResolvedValue({ data: { id: FORM_ID } });

    await forms.setFormStatus(FORM_ID, "published");
    await forms.deleteForm(FORM_ID);
    const created = await forms.createFormFromTemplate("inscription-evenement");

    expect(api.forms.updateStatus).toHaveBeenCalledWith({
      params: { id: FORM_ID },
      body: { status: "published" },
    });
    expect(api.forms.destroy).toHaveBeenCalledWith({ params: { id: FORM_ID } });
    expect(api.forms.storeFromTemplate).toHaveBeenCalledWith({
      body: { slug: "inscription-evenement" },
    });
    expect(created.id).toBe(FORM_ID);
  });

  it("une erreur de l'API devient une ApiError avec son message français", async () => {
    const body = { errors: [{ message: "Ressource introuvable." }] };
    const kyError = Object.assign(new Error("HTTP 404"), {
      response: new Response(JSON.stringify(body), { status: 404 }),
      request: new Request("http://localhost/api/v1/forms/x"),
      options: {},
    });
    api.forms.show.mockRejectedValue(new TuyauHTTPError(kyError as never, body));
    const error = await forms.getMyForm(FORM_ID).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 404, message: "Ressource introuvable." });
  });
});
