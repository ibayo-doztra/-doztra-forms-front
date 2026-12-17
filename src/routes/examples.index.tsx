import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Bug,
  Calendar,
  GraduationCap,
  Loader2,
  MessageSquare,
  Rocket,
  ShoppingBag,
  Smile,
  Sparkles,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { DoztraLogo } from "@/components/layout/DoztraLogo";
import { ensureUser } from "@/lib/api/use-auth";
import { createFormFromTemplate } from "@/lib/forms.functions";
import {
  FORM_TEMPLATES,
  TEMPLATE_CATEGORIES,
  type FormTemplate,
  type TemplateCategory,
} from "@/lib/form-templates";

export const Route = createFileRoute("/examples/")({
  head: () => ({
    meta: [
      { title: "Exemples de formulaires — Doztra Forms" },
      {
        name: "description",
        content:
          "Inspirez-vous de 10 modèles prêts à l'emploi : contact, RH, événements, satisfaction, leads, santé, e-commerce. Démarrez en un clic.",
      },
      { property: "og:title", content: "Exemples de formulaires — Doztra Forms" },
      {
        property: "og:description",
        content:
          "10 modèles de formulaires pour démarrer vite : contact, satisfaction, candidatures et plus.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://forms.doztra.cloud/examples" },
    ],
    links: [{ rel: "canonical", href: "https://forms.doztra.cloud/examples" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Exemples de formulaires — Doztra Forms",
          description: "Galerie de 10 modèles de formulaires prêts à l'emploi sur Doztra Forms.",
          url: "https://forms.doztra.cloud/examples",
          hasPart: FORM_TEMPLATES.map((t) => ({
            "@type": "CreativeWork",
            name: t.name,
            description: t.description,
            url: `https://forms.doztra.cloud/examples/${t.slug}`,
          })),
        }),
      },
    ],
  }),
  component: ExamplesPage,
});

const ICONS: Record<FormTemplate["iconName"], LucideIcon> = {
  MessageSquare,
  Briefcase,
  Calendar,
  Smile,
  Rocket,
  GraduationCap,
  Sparkles,
  ShoppingBag,
  Stethoscope,
  Bug,
};

function ExamplesPage() {
  const [filter, setFilter] = useState<TemplateCategory | "all">("all");

  const visible = useMemo(
    () => (filter === "all" ? FORM_TEMPLATES : FORM_TEMPLATES.filter((t) => t.category === filter)),
    [filter],
  );

  return (
    <main className="min-h-screen bg-surface text-foreground">
      <header className="container mx-auto flex items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="bg-white p-1.5 shadow-sm" style={{ borderRadius: 10 }}>
            <DoztraLogo className="size-8" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight">Doztra Forms</span>
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Retour à l'accueil
        </Link>
      </header>

      <section className="container mx-auto px-6 pt-8 pb-6 text-center">
        <span className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          Galerie
        </span>
        <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
          10 modèles prêts à l'emploi
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
          Parcourez des exemples concrets qui montrent la puissance de l'éditeur — logique
          conditionnelle, notations, branding et plus.
        </p>
      </section>

      <section className="container mx-auto px-6 pb-4">
        <div
          role="tablist"
          aria-label="Filtrer par catégorie"
          className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-2"
        >
          <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
            Tous
          </FilterChip>
          {TEMPLATE_CATEGORIES.map((c) => (
            <FilterChip key={c} active={filter === c} onClick={() => setFilter(c)}>
              {c}
            </FilterChip>
          ))}
        </div>
      </section>

      <section className="container mx-auto px-6 pb-20">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((t) => (
            <TemplateCard key={t.slug} template={t} />
          ))}
        </div>
      </section>
    </main>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border bg-background text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function TemplateCard({ template }: { template: FormTemplate }) {
  const Icon = ICONS[template.iconName];
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const createFn = useServerFn(createFormFromTemplate);
  const [navigating, setNavigating] = useState(false);
  const mutation = useMutation({
    mutationFn: () => createFn({ data: { slug: template.slug } }),
    onSuccess: ({ id }) => {
      setNavigating(true);
      navigate({ to: "/forms/$id/edit", params: { id } }).catch(() => setNavigating(false));
    },
    onError: (e: Error) => {
      setNavigating(false);
      const msg = e.message ?? "";
      if (/unauthorized|401|no authorization/i.test(msg)) {
        navigate({ to: "/auth" });
        return;
      }
      toast.error(msg || "Impossible de créer le formulaire");
    },
  });

  async function handleUse() {
    const user = await ensureUser(queryClient).catch(() => null);
    if (!user) {
      setNavigating(true);
      navigate({ to: "/auth" }).catch(() => setNavigating(false));
      return;
    }
    mutation.mutate();
  }

  const loading = mutation.isPending || navigating;

  return (
    <article
      aria-labelledby={`tpl-${template.slug}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-16px_rgba(11,30,64,0.25)]"
    >
      <div className={`h-2 w-full bg-gradient-to-r ${template.accent}`} />
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-accent/10 text-accent">
            <Icon className="size-5" />
          </div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            {template.category}
          </span>
        </div>
        <h2 id={`tpl-${template.slug}`} className="mt-4 font-display text-lg font-semibold">
          {template.name}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{template.description}</p>

        <ul className="mt-4 flex flex-wrap gap-1.5">
          {template.highlights.map((h) => (
            <li
              key={h}
              className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground"
            >
              {h}
            </li>
          ))}
        </ul>

        <div className="mt-5 text-xs text-muted-foreground">
          {template.fields.length} champ{template.fields.length > 1 ? "s" : ""}
        </div>

        <div className="mt-6 flex items-center gap-2">
          <Link
            to="/examples/$slug"
            params={{ slug: template.slug }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-foreground/15 bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-foreground/30"
          >
            Aperçu
            <ArrowRight className="size-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleUse}
            disabled={loading}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
          >
            {loading ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Création…
              </>
            ) : (
              "Utiliser"
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
