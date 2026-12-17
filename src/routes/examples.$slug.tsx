import { useMemo, useState } from "react";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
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
import { FieldRenderer } from "@/components/public-form/FieldRenderer";
import { FIELD_TYPE_META, isFieldVisible } from "@/lib/field-types";
import { ensureUser } from "@/lib/api/use-auth";
import { createFormFromTemplate } from "@/lib/forms.functions";
import { getTemplate, type FormTemplate } from "@/lib/form-templates";

export const Route = createFileRoute("/examples/$slug")({
  loader: ({ params }): { template: FormTemplate } => {
    const tpl = getTemplate(params.slug);
    if (!tpl) throw notFound();
    return { template: tpl };
  },
  head: ({ loaderData }) => {
    const tpl = loaderData?.template;
    const title = tpl ? `${tpl.name} — Exemple Doztra Forms` : "Exemple — Doztra Forms";
    const description = tpl?.description ?? "Exemple de formulaire Doztra.";
    const url = tpl
      ? `https://forms.doztra.cloud/examples/${tpl.slug}`
      : "https://forms.doztra.cloud/examples";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: tpl
        ? [
            {
              type: "application/ld+json",
              children: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "Product",
                name: tpl.name,
                description: tpl.description,
                url,
                category: tpl.category,
                brand: { "@type": "Organization", name: "Doztra" },
                offers: {
                  "@type": "Offer",
                  price: "0",
                  priceCurrency: "EUR",
                  availability: "https://schema.org/InStock",
                  url,
                },
              }),
            },
          ]
        : [],
    };
  },
  notFoundComponent: () => (
    <main className="container mx-auto px-6 py-24 text-center">
      <h1 className="font-display text-3xl font-bold">Modèle introuvable</h1>
      <p className="mt-3 text-muted-foreground">Ce modèle n'existe pas ou a été retiré.</p>
      <Link
        to="/examples"
        className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-background px-5 py-2.5 text-sm font-medium"
      >
        <ArrowLeft className="size-4" />
        Retour à la galerie
      </Link>
    </main>
  ),
  errorComponent: ({ error, reset }) => (
    <main className="container mx-auto px-6 py-24 text-center">
      <h1 className="font-display text-3xl font-bold">Une erreur est survenue</h1>
      <p className="mt-3 text-muted-foreground">
        {error instanceof Error ? error.message : "Veuillez réessayer."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-full border border-border bg-background px-5 py-2.5 text-sm font-medium"
      >
        Réessayer
      </button>
    </main>
  ),
  component: ExampleDetailPage,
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

function ExampleDetailPage() {
  const { template } = Route.useLoaderData() as { template: FormTemplate };
  const Icon = ICONS[template.iconName];
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const createFn = useServerFn(createFormFromTemplate);
  const [navigating, setNavigating] = useState(false);
  const [values, setValues] = useState<Record<string, unknown>>({});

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

  const visibleFields = useMemo(
    () => template.fields.filter((f) => isFieldVisible(f, values)),
    [template.fields, values],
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
          to="/examples"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Retour à la galerie
        </Link>
      </header>

      <section className="container mx-auto grid gap-10 px-6 py-10 lg:grid-cols-[1fr_1.2fr]">
        {/* LEFT — Summary */}
        <div>
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-xl bg-accent/10 text-accent">
              <Icon className="size-6" />
            </div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              {template.category}
            </span>
          </div>
          <h1 className="mt-5 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {template.name}
          </h1>
          <p className="mt-4 text-muted-foreground">{template.description}</p>

          <ul className="mt-5 flex flex-wrap gap-1.5">
            {template.highlights.map((h) => (
              <li key={h} className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs text-accent">
                {h}
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <h2 className="font-display text-sm font-semibold uppercase tracking-widest text-muted-foreground">
              Champs ({template.fields.length})
            </h2>
            <ul className="mt-3 space-y-2">
              {template.fields.map((f) => (
                <li
                  key={f.id}
                  className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  <span className="truncate">
                    {f.label}
                    {f.required ? <span className="text-accent"> *</span> : null}
                  </span>
                  <span className="ml-3 shrink-0 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    {FIELD_TYPE_META[f.type].label}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-8 flex gap-2">
            <button
              type="button"
              onClick={handleUse}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Création…
                </>
              ) : (
                "Utiliser ce modèle"
              )}
            </button>
            <Link
              to="/examples"
              className="inline-flex items-center justify-center rounded-full border border-foreground/15 bg-background px-5 py-3 text-sm font-medium text-foreground transition-colors hover:border-foreground/30"
            >
              Autres modèles
            </Link>
          </div>
        </div>

        {/* RIGHT — Live preview */}
        <div>
          <div className="overflow-hidden rounded-2xl border border-border bg-background shadow-[0_18px_40px_-24px_rgba(11,30,64,0.2)]">
            <div className="flex items-center justify-between border-b border-border bg-muted/40 px-5 py-3 text-xs text-muted-foreground">
              <span className="font-mono uppercase tracking-widest">Aperçu</span>
              <span>Lecture seule</span>
            </div>
            <div className="space-y-5 px-6 py-7">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight">{template.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{template.formDescription}</p>
              </div>
              <div className="space-y-5">
                {visibleFields.map((f) => (
                  <FieldRenderer
                    key={f.id}
                    field={f}
                    value={values[f.id]}
                    onChange={(v) => setValues((prev) => ({ ...prev, [f.id]: v }))}
                  />
                ))}
              </div>
              <button
                type="button"
                disabled
                title="Aperçu uniquement — utilisez le modèle pour l'activer"
                className="w-full cursor-not-allowed rounded-full bg-foreground/80 px-5 py-3 text-sm font-semibold text-background opacity-70"
              >
                Envoyer (désactivé en aperçu)
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
