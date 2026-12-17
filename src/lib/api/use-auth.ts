import { useQuery, type QueryClient } from "@tanstack/react-query";
import { ApiError } from "./client";
import { getProfile, logout, type AuthUser } from "./auth";

export const PROFILE_QUERY_KEY = ["account", "profile"] as const;

/**
 * « Suis-je connecté ? » : GET /account/profile répond 200 (connecté) ou 401 (non connecté).
 * Un 401 n'est pas une erreur ici : la requête renvoie alors `null`.
 */
async function fetchProfileOrNull(): Promise<AuthUser | null> {
  try {
    return await getProfile();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export const profileQuery = {
  queryKey: PROFILE_QUERY_KEY,
  queryFn: fetchProfileOrNull,
  retry: false,
  staleTime: 60_000,
};

/** Session courante, lue dans le navigateur uniquement (le rendu serveur n'a pas le cookie). */
export function useAuth() {
  const query = useQuery({ ...profileQuery, enabled: typeof window !== "undefined" });
  const user = query.data ?? null;
  return { user, isAuthenticated: user !== null, isLoading: query.isPending };
}

/** Garde de route : l'utilisateur connecté, ou `null` (toujours `null` au rendu serveur). */
export async function ensureUser(queryClient: QueryClient): Promise<AuthUser | null> {
  if (typeof window === "undefined") return null;
  return queryClient.ensureQueryData(profileQuery);
}

/** Après une connexion réussie : le profil est déjà connu, inutile de le redemander. */
export function setSignedIn(queryClient: QueryClient, user: AuthUser) {
  queryClient.setQueryData(PROFILE_QUERY_KEY, user);
}

/** Déconnexion : l'API détruit la session et expire son cookie ; on vide tout le cache. */
export async function signOut(queryClient: QueryClient) {
  try {
    await logout();
  } finally {
    queryClient.clear();
    queryClient.setQueryData(PROFILE_QUERY_KEY, null);
  }
}
