import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getBackofficeContext } from "@/lib/backoffice.functions";
import { BackofficeShell } from "@/components/backoffice/BackofficeShell";

export const Route = createFileRoute("/backoffice")({
  ssr: false,
  head: () => ({
    meta: [{ title: "Backoffice — Doztra Forms" }, { name: "robots", content: "noindex,nofollow" }],
  }),
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
  },
  component: BackofficeLayout,
});

function BackofficeLayout() {
  const ctxFn = useServerFn(getBackofficeContext);
  const { data, isLoading, error } = useQuery({
    queryKey: ["backoffice-context"],
    queryFn: () => ctxFn({}),
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
        Vérification des droits d'accès…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-center">
        <div className="max-w-md">
          <h1 className="text-xl font-semibold text-white">Accès refusé</h1>
          <p className="mt-2 text-sm text-slate-400">
            Vous n'avez pas les droits requis pour accéder au backoffice.
          </p>
          <a href="/dashboard" className="mt-4 inline-block text-amber-400 hover:underline">
            Retour au dashboard
          </a>
        </div>
      </div>
    );
  }

  return (
    <BackofficeShell env={data.env} isSuperadmin={data.isSuperadmin} email={data.email}>
      <Outlet />
    </BackofficeShell>
  );
}
