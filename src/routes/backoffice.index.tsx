import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getPlatformStats } from "@/lib/backoffice.functions";

export const Route = createFileRoute("/backoffice/")({
  component: BackofficeOverviewPage,
});

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
      <div className="text-xs uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-white">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

function BackofficeOverviewPage() {
  const fn = useServerFn(getPlatformStats);
  const { data, isLoading } = useQuery({ queryKey: ["bo-stats"], queryFn: () => fn({}) });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Vue d'ensemble plateforme</h2>
        <p className="text-sm text-slate-400">
          Statistiques globales {data ? `· schéma ${data.schema}` : ""}
        </p>
      </div>
      {isLoading || !data ? (
        <div className="text-sm text-slate-400">Chargement…</div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard label="Utilisateurs" value={data.usersCount} />
          <StatCard
            label="Formulaires"
            value={data.formsCount}
            hint={`${data.publishedCount} publiés · ${data.draftCount} brouillons`}
          />
          <StatCard label="Réponses (total)" value={data.responsesTotal} />
          <StatCard
            label="Réponses 7j"
            value={data.responses7d}
            hint={`${data.responses30d} sur 30j`}
          />
        </div>
      )}
    </div>
  );
}
