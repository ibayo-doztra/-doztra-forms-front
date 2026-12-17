import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { listAllForms, deleteAnyForm, setAnyFormStatus } from "@/lib/backoffice.functions";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { boOutlineBtn } from "@/components/backoffice/BackofficeShell";

export const Route = createFileRoute("/backoffice/forms")({
  component: AllFormsPage,
});

function AllFormsPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listAllForms);
  const delFn = useServerFn(deleteAnyForm);
  const statusFn = useServerFn(setAnyFormStatus);

  const { data, isLoading } = useQuery({ queryKey: ["bo-forms"], queryFn: () => listFn({}) });
  const refresh = () => qc.invalidateQueries({ queryKey: ["bo-forms"] });

  const delMut = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Formulaire supprimé");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });
  const statusMut = useMutation({
    mutationFn: (vars: { id: string; status: "draft" | "published" }) => statusFn({ data: vars }),
    onSuccess: () => {
      toast.success("Statut mis à jour");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Tous les formulaires</h2>
        <p className="text-sm text-slate-400">Vue plateforme — accès à tous les propriétaires.</p>
      </div>
      {isLoading || !data ? (
        <div className="text-sm text-slate-400">Chargement…</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="min-w-full divide-y divide-slate-800 text-sm">
            <thead className="bg-slate-900/60 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-3 py-2 text-left">Titre</th>
                <th className="px-3 py-2 text-left">Propriétaire</th>
                <th className="px-3 py-2 text-left">Statut</th>
                <th className="px-3 py-2 text-left">Mis à jour</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {data.map((f) => (
                <tr key={f.id} className="hover:bg-slate-900/40">
                  <td className="px-3 py-2 font-medium text-white">{f.title}</td>
                  <td className="px-3 py-2 text-slate-300">
                    {f.owner_email ?? f.owner_id.slice(0, 8)}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={f.status === "published" ? "text-emerald-400" : "text-slate-400"}
                    >
                      {f.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-400">
                    {new Date(f.updated_at).toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="outline" className={boOutlineBtn}>
                          {f.status === "published" ? "Dépublier" : "Publier"}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            {f.status === "published"
                              ? "Dépublier ce formulaire ?"
                              : "Publier ce formulaire ?"}
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            {f.status === "published"
                              ? `"${f.title}" ne sera plus accessible publiquement.`
                              : `"${f.title}" deviendra accessible publiquement via son lien.`}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() =>
                              statusMut.mutate({
                                id: f.id,
                                status: f.status === "published" ? "draft" : "published",
                              })
                            }
                          >
                            {f.status === "published" ? "Dépublier" : "Publier"}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="destructive">
                          Supprimer
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Supprimer ce formulaire ?</AlertDialogTitle>
                          <AlertDialogDescription>
                            "{f.title}" et toutes ses réponses seront supprimés.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction onClick={() => delMut.mutate(f.id)}>
                            Supprimer
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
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
