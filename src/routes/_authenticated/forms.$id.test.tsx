import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyForm } from "@/lib/forms.functions";
import { FieldRenderer } from "@/components/public-form/FieldRenderer";
import { buildZodSchema, isFieldVisible, type FormSchema, type FormField } from "@/lib/field-types";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FlaskConical, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { sanitizeHtml, isHtmlEmpty } from "@/lib/sanitize-html";

export const Route = createFileRoute("/_authenticated/forms/$id/test")({
  head: () => ({ meta: [{ title: "Tester — Doztra Forms" }] }),
  component: TestFormPage,
});

function TestFormPage() {
  const { id } = Route.useParams();
  const getFn = useServerFn(getMyForm);

  const { data: form, isLoading } = useQuery({
    queryKey: ["form", id],
    queryFn: () => getFn({ data: { id } }),
  });

  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (isLoading || !form) {
    return <div className="text-foreground/40 text-sm">Chargement…</div>;
  }

  const schema = form.schema as unknown as FormSchema;
  const fields: FormField[] = schema.fields ?? [];

  const visibleFields = fields.filter((f) => isFieldVisible(f, values));

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanValues: Record<string, unknown> = {};
    for (const f of fields) {
      if (isFieldVisible(f, values)) cleanValues[f.id] = values[f.id];
    }
    const zod = buildZodSchema(schema, cleanValues);
    const result = zod.safeParse(cleanValues);
    if (!result.success) {
      const errMap: Record<string, string> = {};
      for (const issue of result.error.issues) {
        errMap[String(issue.path[0])] = issue.message;
      }
      setErrors(errMap);
      toast.error("Vérifiez les champs requis.");
      return;
    }
    setErrors({});
    toast.success("Validation réussie — aucune réponse enregistrée (mode test).");
  }

  function reset() {
    setValues({});
    setErrors({});
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/forms/$id/edit"
          params={{ id }}
          className="inline-flex items-center gap-2 text-xs text-foreground/60 hover:text-accent"
        >
          <ArrowLeft className="size-4" /> Retour à l'éditeur
        </Link>
        <Button variant="ghost" size="sm" onClick={reset}>
          <RotateCcw className="size-4" /> Réinitialiser
        </Button>
      </div>

      <div className="bg-accent/10 border border-accent/30 text-accent rounded-xl p-4 flex items-center gap-3 text-sm">
        <FlaskConical className="size-5 shrink-0" />
        <div>
          <p className="font-semibold">Mode test</p>
          <p className="text-foreground/70 text-xs">
            Les réponses envoyées depuis cette page ne sont pas enregistrées.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-border shadow-md p-6 sm:p-10 space-y-8 max-w-2xl mx-auto">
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
          <p className="text-sm text-foreground/40 italic">
            Ce formulaire ne contient pas encore de question.
          </p>
        ) : (
          <form className="space-y-6" onSubmit={onSubmit} noValidate>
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
              className="w-full bg-navy hover:bg-navy/90 text-white py-6 text-sm font-semibold rounded-lg"
            >
              Tester l'envoi
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
