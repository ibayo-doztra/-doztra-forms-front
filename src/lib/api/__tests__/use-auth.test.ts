import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "../client";

const getProfile = vi.fn();
const logout = vi.fn();
vi.mock("../auth", () => ({ getProfile: () => getProfile(), logout: () => logout() }));

const { ensureUser, PROFILE_QUERY_KEY, setSignedIn, signOut } = await import("../use-auth");

const user = {
  id: "8c1f6a52-0000-4000-8000-000000000001",
  email: "createur@example.com",
  fullName: "Créateur",
  createdAt: null,
  updatedAt: null,
  initials: "C",
  roles: [] as ("superadmin" | "backoffice")[],
};

describe("session", () => {
  let queryClient: QueryClient;
  beforeEach(() => {
    queryClient = new QueryClient();
    getProfile.mockReset();
    logout.mockReset();
  });

  it("renvoie l'utilisateur quand le profil répond 200", async () => {
    getProfile.mockResolvedValue(user);
    await expect(ensureUser(queryClient)).resolves.toEqual(user);
  });

  it("renvoie null sans session (401), sans le traiter comme une erreur", async () => {
    getProfile.mockRejectedValue(new ApiError(401, "Vous devez être connecté pour continuer."));
    await expect(ensureUser(queryClient)).resolves.toBeNull();
  });

  it("laisse remonter les autres erreurs", async () => {
    getProfile.mockRejectedValue(new ApiError(500, "Une erreur est survenue. Veuillez réessayer."));
    await expect(ensureUser(queryClient)).rejects.toBeInstanceOf(ApiError);
  });

  it("après connexion, le profil est en cache sans nouvel appel", async () => {
    setSignedIn(queryClient, user);
    await expect(ensureUser(queryClient)).resolves.toEqual(user);
    expect(getProfile).not.toHaveBeenCalled();
  });

  it("la déconnexion appelle l'API et oublie la session, même si l'appel échoue", async () => {
    setSignedIn(queryClient, user);
    queryClient.setQueryData(["forms"], [{ id: "x" }]);
    logout.mockRejectedValue(new ApiError(0, "réseau"));
    await expect(signOut(queryClient)).rejects.toBeInstanceOf(ApiError);
    expect(logout).toHaveBeenCalledOnce();
    expect(queryClient.getQueryData(PROFILE_QUERY_KEY)).toBeNull();
    expect(queryClient.getQueryData(["forms"])).toBeUndefined();
  });
});
