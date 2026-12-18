import { beforeEach, describe, expect, it, vi } from "vitest";

const backoffice = {
  context: vi.fn(),
  stats: vi.fn(),
  users: {
    index: vi.fn(),
    destroy: vi.fn(),
    roles: { grant: vi.fn(), revoke: vi.fn() },
    permissions: { update: vi.fn() },
  },
  forms: { index: vi.fn(), updateStatus: vi.fn(), destroy: vi.fn() },
  responses: { index: vi.fn(), destroy: vi.fn() },
  auditLogs: { index: vi.fn() },
};

vi.mock("../client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../client")>()),
  client: { api: { backoffice } },
}));

const bo = await import("../backoffice");

const USER_ID = "6f1c0a52-0000-4000-8000-000000000001";

const allFalse = {
  usersRead: false,
  usersWrite: false,
  usersDelete: false,
  formsRead: false,
  formsWrite: false,
  formsDelete: false,
  responsesRead: false,
  responsesWrite: false,
  responsesDelete: false,
  auditRead: false,
  auditWrite: false,
  auditDelete: false,
  statsRead: false,
  statsWrite: false,
  statsDelete: false,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("comptes", () => {
  it("convertit les permissions de l'API en clés de l'écran (users_read…)", async () => {
    backoffice.users.index.mockResolvedValue({
      data: [
        {
          id: USER_ID,
          email: "a@example.com",
          fullName: null,
          createdAt: "2026-12-01T00:00:00.000Z",
          lastSignInAt: null,
          roles: ["backoffice"],
          permissions: { ...allFalse, usersRead: true, statsDelete: true },
        },
        {
          id: "u2",
          email: "b@example.com",
          fullName: "B",
          createdAt: null,
          lastSignInAt: "2026-12-02T00:00:00.000Z",
          roles: [],
          permissions: null,
        },
      ],
      metadata: { lastPage: 1 },
    });

    const [first, second] = await bo.listAllUsers();

    expect(first.permissions?.users_read).toBe(true);
    expect(first.permissions?.stats_delete).toBe(true);
    expect(first.permissions?.forms_write).toBe(false);
    expect(Object.keys(first.permissions ?? {})).toHaveLength(15);
    expect(second).toMatchObject({
      permissions: null,
      last_sign_in_at: "2026-12-02T00:00:00.000Z",
    });
  });

  it("envoie toujours la matrice complète des 15 permissions", async () => {
    backoffice.users.permissions.update.mockResolvedValue({ data: {} });
    await bo.setBackofficePermissions({ userId: USER_ID, permissions: { forms_read: true } });
    expect(backoffice.users.permissions.update).toHaveBeenCalledWith({
      params: { id: USER_ID },
      body: { permissions: { ...allFalse, formsRead: true } },
    });
  });

  it("accorde ou retire un rôle selon grant", async () => {
    backoffice.users.roles.grant.mockResolvedValue({ data: {} });
    backoffice.users.roles.revoke.mockResolvedValue({ data: {} });
    await bo.setUserRole({ userId: USER_ID, role: "backoffice", grant: true });
    await bo.setUserRole({ userId: USER_ID, role: "superadmin", grant: false });
    expect(backoffice.users.roles.grant).toHaveBeenCalledWith({
      params: { id: USER_ID, role: "backoffice" },
    });
    expect(backoffice.users.roles.revoke).toHaveBeenCalledWith({
      params: { id: USER_ID, role: "superadmin" },
    });
  });
});

describe("listes paginées", () => {
  it("charge toutes les pages des formulaires", async () => {
    const form = (id: string) => ({
      id,
      title: id,
      status: "draft",
      ownerId: USER_ID,
      ownerEmail: "a@example.com",
      responseCount: 0,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });
    backoffice.forms.index
      .mockResolvedValueOnce({ data: [form("f1")], metadata: { lastPage: 2 } })
      .mockResolvedValueOnce({ data: [form("f2")], metadata: { lastPage: 2 } });

    const rows = await bo.listAllForms();
    expect(rows.map((r) => r.id)).toEqual(["f1", "f2"]);
    expect(rows[0]).toMatchObject({ owner_email: "a@example.com", owner_id: USER_ID });
  });

  it("s'arrête aux 500 réponses les plus récentes", async () => {
    const page = (n: number) => ({
      data: Array.from({ length: 100 }, (_, i) => ({
        id: `r${n}-${i}`,
        formId: "f",
        data: {},
        submittedAt: "2026-12-01T00:00:00.000Z",
      })),
      metadata: { lastPage: 9 },
    });
    for (let n = 1; n <= 9; n++) backoffice.responses.index.mockResolvedValueOnce(page(n));

    const rows = await bo.listAllResponses();
    expect(rows).toHaveLength(500);
    expect(backoffice.responses.index).toHaveBeenCalledTimes(5);
    expect(rows[0]).toMatchObject({ form_id: "f", submitted_at: "2026-12-01T00:00:00.000Z" });
  });
});

describe("statistiques", () => {
  it("renvoie l'environnement de l'API à la place de l'ancien schéma", async () => {
    backoffice.stats.mockResolvedValue({ data: { usersCount: 2 } });
    backoffice.context.mockResolvedValue({ data: { env: "prod" } });
    expect(await bo.getPlatformStats()).toEqual({ usersCount: 2, schema: "prod" });
  });
});
