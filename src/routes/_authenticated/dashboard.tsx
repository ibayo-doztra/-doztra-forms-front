import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listMyForms, getDashboardStats } from "@/lib/forms.functions";
import { FormCard } from "@/components/dashboard/FormCard";
import { FormCardSkeleton } from "@/components/dashboard/FormCardSkeleton";
import { KpiCard } from "@/components/dashboard/KpiCard";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Tableau de bord — Doztra Forms" },
      {
        name: "description",
        content:
          "Vue d'ensemble de vos formulaires Doztra Forms : statistiques de réponses, formulaires publiés et activité récente.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Tableau de bord — Doztra Forms" },
      {
        property: "og:description",
        content: "Suivez l'activité de vos formulaires Doztra Forms depuis votre tableau de bord.",
      },
    ],
    links: [{ rel: "canonical", href: "https://forms.doztra.cloud/dashboard" }],
  }),
  component: DashboardPage,
});

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `il y a ${d} j`;
  const mo = Math.floor(d / 30);
  return `il y a ${mo} mois`;
}

function DashboardPage() {
  const formsFn = useServerFn(listMyForms);
  const statsFn = useServerFn(getDashboardStats);

  const { data: forms = [], isLoading: formsLoading } = useQuery({
    queryKey: ["forms"],
    queryFn: () => formsFn(),
  });
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => statsFn(),
  });

  const recent = forms.slice(0, 4);

  // Real 7d vs previous 7d delta
  let trend7d: string | undefined;
  let trend7dTone: "up" | "down" | "neutral" = "neutral";
  if (stats) {
    const { responses7d, responsesPrev7d } = stats;
    if (responsesPrev7d === 0 && responses7d === 0) {
      trend7d = undefined;
    } else if (responsesPrev7d === 0) {
      trend7d = `+${responses7d} cette semaine`;
      trend7dTone = "up";
    } else {
      const pct = Math.round(((responses7d - responsesPrev7d) / responsesPrev7d) * 100);
      if (pct === 0) {
        trend7d = "stable";
        trend7dTone = "neutral";
      } else {
        trend7d = `${pct > 0 ? "+" : ""}${pct}%`;
        trend7dTone = pct > 0 ? "up" : "down";
      }
    }
  }

  return (
    <div className="space-y-12">
      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="animate-fade-up">
          <KpiCard
            loading={statsLoading}
            label="Total Réponses"
            value={(stats?.totalResponses ?? 0).toLocaleString("fr-FR")}
            trend={trend7d}
            trendTone={trend7dTone}
          />
        </div>
        <div className="animate-fade-up" style={{ animationDelay: "80ms" }}>
          <KpiCard
            loading={statsLoading}
            label="Formulaires"
            value={String(stats?.formsCount ?? 0)}
            trend={
              stats
                ? stats.draftCount > 0
                  ? `${stats.draftCount} brouillon${stats.draftCount > 1 ? "s" : ""}`
                  : "aucun brouillon"
                : undefined
            }
            trendTone="neutral"
          />
        </div>
        <div className="animate-fade-up" style={{ animationDelay: "160ms" }}>
          <KpiCard
            loading={statsLoading}
            label="Publiés"
            value={String(stats?.publishedCount ?? 0)}
            trend={stats && stats.publishedCount > 0 ? "LIVE" : "—"}
            trendTone={stats && stats.publishedCount > 0 ? "accent" : "neutral"}
          />
        </div>
        <div className="animate-fade-up" style={{ animationDelay: "240ms" }}>
          <KpiCard
            loading={statsLoading}
            label="Dernière Réponse"
            value={stats?.lastResponseAt ? formatRelative(stats.lastResponseAt) : "—"}
            trend={stats?.lastResponseFormTitle ?? (stats?.lastResponseAt ? undefined : "aucune")}
            trendTone="neutral"
          />
        </div>
      </section>

      {/* Recent forms */}
      <section className="space-y-6 animate-fade-up" style={{ animationDelay: "320ms" }}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold">Formulaires récents</h2>
          <Link
            to="/forms"
            className="text-xs font-medium text-foreground/40 hover:text-accent transition-colors"
          >
            Voir tout →
          </Link>
        </div>

        {formsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[0, 1, 2, 3].map((i) => (
              <FormCardSkeleton key={i} />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recent.map((f, i) => (
              <div
                key={f.id}
                className="animate-fade-up"
                style={{ animationDelay: `${360 + i * 80}ms` }}
              >
                <FormCard form={f} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-border bg-white p-12 text-center">
      <p className="font-display text-lg font-semibold">Aucun formulaire pour l'instant</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Cliquez sur « Créer un formulaire » en haut à droite pour commencer.
      </p>
    </div>
  );
}
