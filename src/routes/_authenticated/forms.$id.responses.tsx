import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyForm, listResponses } from "@/lib/forms.functions";
import type { FormSchema, FormField } from "@/lib/field-types";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/forms/$id/responses")({
  head: () => ({ meta: [{ title: "Réponses — Doztra Forms" }] }),
  component: ResponsesPage,
});

function ResponsesPage() {
  const { id } = Route.useParams();
  const getFormFn = useServerFn(getMyForm);
  const listFn = useServerFn(listResponses);

  const { data: form } = useQuery({
    queryKey: ["form", id],
    queryFn: () => getFormFn({ data: { id } }),
  });
  const { data: responses = [], isLoading } = useQuery({
    queryKey: ["responses", id],
    queryFn: () => listFn({ data: { formId: id } }),
  });

  const fields: FormField[] = useMemo(
    () => (form?.schema as unknown as FormSchema)?.fields ?? [],
    [form],
  );

  function renderCell(value: unknown) {
    if (value == null) return <span className="text-foreground/30">—</span>;
    if (Array.isArray(value)) return value.join(", ");
    return String(value);
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          {form ? (
            <h2 className="font-display text-xl font-semibold">{form.title}</h2>
          ) : (
            <Skeleton className="h-7 w-48" />
          )}
          {isLoading ? (
            <Skeleton className="h-4 w-24" />
          ) : (
            <p className="text-sm text-foreground/40">
              {responses.length} réponse{responses.length > 1 ? "s" : ""}
            </p>
          )}
        </div>
        <Link to="/forms" className="text-xs font-medium text-foreground/40 hover:text-accent">
          ← Retour
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-border shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface border-b border-border">
              <tr>
                <th className="px-4 py-3 text-[10px] uppercase tracking-wider text-foreground/50 font-mono font-semibold">
                  Date
                </th>
                {fields.map((f) => (
                  <th
                    key={f.id}
                    className="px-4 py-3 text-[10px] uppercase tracking-wider text-foreground/50 font-mono font-semibold"
                  >
                    {f.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => {
                  const cols = fields.length > 0 ? fields.length : 3;
                  return (
                    <tr key={`sk-${i}`}>
                      <td className="px-4 py-3">
                        <Skeleton className="h-4 w-32" />
                      </td>
                      {Array.from({ length: cols }).map((__, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4 w-full max-w-32" />
                        </td>
                      ))}
                    </tr>
                  );
                })
              ) : responses.length === 0 ? (
                <tr>
                  <td
                    colSpan={fields.length + 1}
                    className="px-4 py-12 text-center text-foreground/40"
                  >
                    Aucune réponse pour l'instant.
                  </td>
                </tr>
              ) : (
                responses.map((r) => {
                  const data = r.data as Record<string, unknown>;
                  return (
                    <tr key={r.id} className="hover:bg-surface/60">
                      <td className="px-4 py-3 text-foreground/60 font-mono text-xs">
                        {new Date(r.submitted_at).toLocaleString("fr-FR")}
                      </td>
                      {fields.map((f) => (
                        <td key={f.id} className="px-4 py-3">
                          {renderCell(data[f.id])}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-foreground/40 font-mono">
        Graphiques et exports CSV/XLSX/PDF arrivent dans la prochaine itération.
      </p>
    </div>
  );
}
