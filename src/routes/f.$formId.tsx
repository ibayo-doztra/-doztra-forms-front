import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getPublicForm, submitResponse, waitMinFillDelay } from "@/lib/api/public-forms";
import { FieldRenderer } from "@/components/public-form/FieldRenderer";
import { buildZodSchema, isFieldVisible, type FormSchema, type FormField } from "@/lib/field-types";
import { Button } from "@/components/ui/button";
import { DoztraLogo } from "@/components/layout/DoztraLogo";
import doztraLogo from "@/assets/doztra-logo.png";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { sanitizeHtml, isHtmlEmpty } from "@/lib/sanitize-html";

export const Route = createFileRoute("/f/$formId")({
  loader: async ({ params }) => {
    try {
      const form = await getPublicForm(params.formId);
      return { formTitle: form?.title ?? null };
    } catch {
      return { formTitle: null };
    }
  },
  head: ({ params, loaderData }) => {
    const name = loaderData?.formTitle?.trim();
    const title = name ? `${name} — Doztra Forms` : "Répondre au formulaire — Doztra Forms";
    const description = name
      ? `Répondez au formulaire « ${name} » publié sur Doztra Forms.`
      : "Répondez en quelques instants à ce formulaire publié sur Doztra Forms.";
    const url = `https://forms.doztra.cloud/f/${params.formId}`;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
      ],
      links: [
        { rel: "canonical", href: url },
        { rel: "preload", as: "image", href: doztraLogo, fetchpriority: "high" },
      ],
    };
  },
  component: PublicFormPage,
});

function PublicFormPage() {
  const { formId } = Route.useParams();
  // Lu dans le navigateur : le jeton anti-robots (à usage unique) date de l'ouverture de la page.
  const {
    data: form,
    isLoading,
    dataUpdatedAt: tokenReceivedAt,
  } = useQuery({
    queryKey: ["public-form", formId],
    queryFn: () => getPublicForm(formId),
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [password, setPassword] = useState("");
  const [website, setWebsite] = useState("");

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-muted-foreground text-sm font-sans">
        Chargement…
      </div>
    );
  }

  if (!form) {
    void notFound;
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center font-sans">
        <div className="text-center space-y-2">
          <h1 className="font-display text-2xl font-bold">Formulaire indisponible</h1>
          <p className="text-sm text-foreground/60">
            Ce formulaire n'est pas publié ou n'existe pas.
          </p>
        </div>
      </div>
    );
  }

  // Server enforces closeAt — surface a friendly message client-side too
  const closedAt = form.closeAt ? Date.parse(form.closeAt) : NaN;
  const isClosed = !Number.isNaN(closedAt) && Date.now() > closedAt;
  if (isClosed) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center font-sans">
        <div className="text-center space-y-2 max-w-md px-4">
          <h1 className="font-display text-2xl font-bold">Formulaire fermé</h1>
          <p className="text-sm text-foreground/60">
            Ce formulaire n'accepte plus de nouvelles réponses.
          </p>
        </div>
      </div>
    );
  }

  const schema = form.schema as unknown as FormSchema;
  const fields: FormField[] = schema.fields ?? [];
  const branding = schema.branding ?? {};

  const visibleFields = fields.filter((f) => isFieldVisible(f, values));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form?.passwordRequired && password.trim().length === 0) {
      toast.error("Mot de passe requis.");
      return;
    }
    // Strip values from hidden fields
    const cleanValues: Record<string, unknown> = {};
    for (const f of fields) {
      if (isFieldVisible(f, values)) cleanValues[f.id] = values[f.id];
    }
    const zod = buildZodSchema(schema, cleanValues);
    const result = zod.safeParse(cleanValues);
    if (!result.success) {
      const errMap: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0]);
        errMap[key] = issue.message;
      }
      setErrors(errMap);
      toast.error("Vérifiez les champs requis.");
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      if (!form) return;
      // Un envoi trop rapide serait ignoré par l'API : on attend le reste du délai minimal.
      await waitMinFillDelay(tokenReceivedAt);
      await submitResponse({
        formId,
        data: result.data,
        ...(form.passwordRequired ? { password } : {}),
        submissionToken: form.submissionToken,
        website,
      });
      setSubmitted(true);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center px-4 font-sans">
        <div className="bg-white rounded-2xl border border-border shadow-md p-8 sm:p-12 max-w-md text-center space-y-4">
          <div className="size-16 rounded-full bg-accent/10 text-accent mx-auto flex items-center justify-center">
            <Check className="size-8" />
          </div>
          <h1 className="font-display text-2xl font-bold">Merci pour votre réponse !</h1>
          <p className="text-sm text-foreground/60">
            Votre réponse a bien été enregistrée. Vous pouvez fermer cette page.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-surface font-sans bg-cover bg-center bg-fixed relative"
      style={
        branding.backgroundUrl ? { backgroundImage: `url(${branding.backgroundUrl})` } : undefined
      }
    >
      {branding.backgroundUrl && (
        <div className="absolute inset-0 bg-surface/80 backdrop-blur-sm" />
      )}
      <main className="relative max-w-xl mx-auto px-4 py-10 sm:py-16">
        <div className="bg-white rounded-2xl border border-border shadow-md p-6 sm:p-10 space-y-8">
          {branding.logoUrl && (
            <img
              src={branding.logoUrl}
              alt={`Logo ${form.title}`}
              className="h-16 w-auto object-contain"
            />
          )}
          <header className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              {form.title}
            </h1>
            {!isHtmlEmpty(form.description) ? (
              <div
                className="rich-text text-base text-foreground/60 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(form.description) }}
              />
            ) : null}
          </header>

          {fields.length === 0 ? (
            <p className="text-sm text-muted-foreground italic">
              Ce formulaire ne contient pas encore de question.
            </p>
          ) : (
            <form className="space-y-6" onSubmit={onSubmit} noValidate>
              {/* Champ leurre : hors écran, ignoré des lecteurs d'écran ; seul un robot le remplit. */}
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "-10000px",
                  top: "auto",
                  width: 1,
                  height: 1,
                  overflow: "hidden",
                }}
              >
                <label htmlFor="form-website">Site web</label>
                <input
                  id="form-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>
              {form.passwordRequired && (
                <div className="space-y-1.5">
                  <label htmlFor="form-password" className="text-sm font-medium">
                    Mot de passe requis
                  </label>
                  <input
                    id="form-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="off"
                    className="w-full rounded-lg border border-border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-accent/40"
                    placeholder="Saisissez le mot de passe"
                  />
                </div>
              )}
              {visibleFields.map((f) => (
                <FieldRenderer
                  key={f.id}
                  field={f}
                  value={values[f.id]}
                  error={errors[f.id]}
                  onChange={(v) => setValues((prev) => ({ ...prev, [f.id]: v }))}
                />
              ))}
              <Button
                type="submit"
                disabled={submitting}
                className="w-full bg-navy hover:bg-navy/90 text-white py-6 text-sm font-semibold rounded-lg"
              >
                {submitting ? "Envoi…" : "Envoyer ma réponse"}
              </Button>
            </form>
          )}
        </div>
        <Link
          to="/"
          className="mt-6 flex items-center justify-center gap-2 text-xs font-mono text-muted-foreground hover:text-accent transition-colors"
        >
          <span>Propulsé par Doztra Forms</span>
          <DoztraLogo className="size-5" />
        </Link>
      </main>
    </div>
  );
}
