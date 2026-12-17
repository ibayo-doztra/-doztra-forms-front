import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listAuditLogs } from "@/lib/backoffice.functions";

export const Route = createFileRoute("/backoffice/audit")({
  component: AuditPage,
});

function AuditPage() {
  const fn = useServerFn(listAuditLogs);
  const { data, isLoading } = useQuery({
    queryKey: ["bo-audit"],
    queryFn: () => fn({ data: { limit: 200 } }),
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Logs d'audit</h2>
        <p className="text-sm text-slate-400">200 dernières actions sensibles.</p>
      </div>
      {isLoading || !data ? (
        <div className="text-sm text-slate-400">Chargement…</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="min-w-full divide-y divide-slate-800 text-sm">
            <thead className="bg-slate-900/60 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-3 py-2 text-left">Date</th>
                <th className="px-3 py-2 text-left">Acteur</th>
                <th className="px-3 py-2 text-left">Action</th>
                <th className="px-3 py-2 text-left">Cible</th>
                <th className="px-3 py-2 text-left">Env</th>
                <th className="px-3 py-2 text-left">Métadonnées</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {data.map((l) => (
                <tr key={l.id} className="hover:bg-slate-900/40 align-top">
                  <td className="px-3 py-2 text-slate-400 whitespace-nowrap">
                    {new Date(l.created_at).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-slate-300">
                    {l.actor_email ?? l.actor_id?.slice(0, 8) ?? "—"}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-amber-300">{l.action}</td>
                  <td className="px-3 py-2 text-slate-400 text-xs">
                    {l.target_type ?? "—"} {l.target_id ? `· ${l.target_id.slice(0, 8)}` : ""}
                  </td>
                  <td className="px-3 py-2 text-xs text-slate-400">{l.env}</td>
                  <td className="px-3 py-2 text-xs text-slate-400 max-w-sm truncate">
                    {JSON.stringify(l.metadata)}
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
