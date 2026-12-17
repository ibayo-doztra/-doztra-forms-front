import { QueryCache, QueryClient, MutationCache } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { ApiError } from "@/lib/api/client";
import { PROFILE_QUERY_KEY } from "@/lib/api/use-auth";

export const getRouter = () => {
  // Session expirée : un 401 sur n'importe quel appel (hors lecture du profil, où il signifie
  // simplement « non connecté ») oublie le profil et renvoie vers /auth.
  const onApiError = (error: unknown) => {
    if (!(error instanceof ApiError) || error.status !== 401) return;
    if (typeof window === "undefined") return;
    queryClient.setQueryData(PROFILE_QUERY_KEY, null);
    if (window.location.pathname !== "/auth") void router.navigate({ to: "/auth" });
  };

  const queryClient: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: onApiError }),
    mutationCache: new MutationCache({ onError: onApiError }),
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
