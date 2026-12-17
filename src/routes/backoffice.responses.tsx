import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { listAllResponses, deleteResponse } from "@/lib/backoffice.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/backoffice/responses")({
  component: AllResponsesPage,
});

function AllResponsesPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listAllResponses);
  const delFn = useServerFn(deleteResponse);
  const { data, isLoading } = useQuery({
    queryKey: ["bo-responses"],
    queryFn: () => listFn({ data: {} }),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Réponse supprimée");
      qc.invalidateQueries({ queryKey: ["bo-responses"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Réponses</h2>
        <p className="text-sm text-slate-400">
          500 dernières réponses, tous formulaires confondus.
        </p>
      </div>
      {isLoading || !data ? (
        <div className="text-sm text-slate-400">Chargement…</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="min-w-full divide-y divide-slate-800 text-sm">
            <thead className="bg-slate-900/60 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-3 py-2 text-left">Formulaire</th>
                <th className="px-3 py-2 text-left">Soumise</th>
                <th className="px-3 py-2 text-left">Aperçu</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {data.map((r) => (
                <tr key={r.id} className="hover:bg-slate-900/40 align-top">
                  <td className="px-3 py-2 text-slate-300">{r.form_id.slice(0, 8)}</td>
                  <td className="px-3 py-2 text-slate-400">
                    {new Date(r.submitted_at).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-slate-300 max-w-md">
                    <pre className="whitespace-pre-wrap break-words text-xs text-slate-400">
                      {JSON.stringify(r.data, null, 0).slice(0, 200)}
                    </pre>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <Button size="sm" variant="destructive" onClick={() => delMut.mutate(r.id)}>
                      Supprimer
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
