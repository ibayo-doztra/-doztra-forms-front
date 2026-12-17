import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listMyForms, deleteForm, setFormStatus } from "@/lib/forms.functions";
import { Button } from "@/components/ui/button";
import {
  Copy,
  Eye,
  Trash2,
  Pencil,
  BarChart3,
  QrCode,
  MoreHorizontal,
  Globe,
  EyeOff,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FormQRCode } from "@/components/forms/FormQRCode";
import { stripHtml } from "@/lib/sanitize-html";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/forms/")({
  head: () => ({
    meta: [
      { title: "Mes formulaires — Doztra Forms" },
      {
        name: "description",
        content:
          "Gérez tous vos formulaires Doztra : créez, publiez, partagez par lien ou QR code et suivez les réponses depuis un seul tableau.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Mes formulaires — Doztra Forms" },
      {
        property: "og:description",
        content:
          "Tableau de bord de vos formulaires Doztra : édition, publication, partage et suivi des réponses.",
      },
      { property: "og:url", content: "https://forms.doztra.cloud/forms" },
    ],
    links: [{ rel: "canonical", href: "https://forms.doztra.cloud/forms" }],
  }),
  component: FormsListPage,
});

function FormsListPage() {
  const queryClient = useQueryClient();
  const listFn = useServerFn(listMyForms);
  const delFn = useServerFn(deleteForm);
  const statusFn = useServerFn(setFormStatus);

  const [qrFor, setQrFor] = useState<{ id: string; title: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; title: string } | null>(null);
  const [unpublishTarget, setUnpublishTarget] = useState<{ id: string; title: string } | null>(
    null,
  );

  const { data: forms = [], isLoading } = useQuery({
    queryKey: ["forms"],
    queryFn: () => listFn(),
  });

  const delMutation = useMutation({
    mutationFn: (id: string) => delFn({ data: { id } }),
    onSuccess: () => {
      toast.success("Formulaire supprimé");
      queryClient.invalidateQueries({ queryKey: ["forms"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const togglePublish = useMutation({
    mutationFn: ({ id, status }: { id: string; status: "draft" | "published" }) =>
      statusFn({ data: { id, status } }),
    onSuccess: () => {
      toast.success("Statut mis à jour");
      queryClient.invalidateQueries({ queryKey: ["forms"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  function copyLink(id: string) {
    const url = `${window.location.origin}/f/${id}`;
    navigator.clipboard.writeText(url);
    toast.success("Lien copié");
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="bg-white rounded-xl border border-border shadow-md overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[860px]">
          <thead className="bg-surface border-b border-border">
            <tr>
              <th className="px-6 py-4 font-semibold text-[10px] uppercase tracking-wider text-foreground/50 font-mono">
                Formulaire
              </th>
              <th className="px-6 py-4 font-semibold text-[10px] uppercase tracking-wider text-foreground/50 font-mono">
                Statut
              </th>
              <th className="px-6 py-4 font-semibold text-[10px] uppercase tracking-wider text-foreground/50 font-mono">
                Réponses
              </th>
              <th className="px-6 py-4 font-semibold text-[10px] uppercase tracking-wider text-foreground/50 font-mono">
                Modifié
              </th>
              <th className="px-6 py-4 text-right font-semibold text-[10px] uppercase tracking-wider text-foreground/50 font-mono">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`sk-${i}`}>
                  <td className="px-6 py-4">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <Skeleton className="h-5 w-20 rounded" />
                  </td>
                  <td className="px-6 py-4">
                    <Skeleton className="h-4 w-8" />
                  </td>
                  <td className="px-6 py-4">
                    <Skeleton className="h-4 w-20" />
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <Skeleton className="size-8 rounded-md" />
                      <Skeleton className="size-8 rounded-md" />
                      <Skeleton className="size-8 rounded-md" />
                      <Skeleton className="h-8 w-20 rounded-md" />
                    </div>
                  </td>
                </tr>
              ))
            ) : forms.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-foreground/40">
                  Aucun formulaire. Créez-en un depuis le bouton en haut.
                </td>
              </tr>
            ) : (
              forms.map((f) => (
                <tr key={f.id} className="hover:bg-surface/60">
                  <td className="px-6 py-4">
                    <p className="font-semibold">{f.title}</p>
                    {stripHtml(f.description) ? (
                      <p className="text-xs text-foreground/40 truncate max-w-xs">
                        {stripHtml(f.description)}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-6 py-4">
                    {f.status === "published" ? (
                      <span className="inline-flex items-center gap-1.5 px-2 py-1 bg-accent/5 text-accent text-[10px] font-bold rounded ring-1 ring-accent/10 font-mono">
                        <span className="size-1.5 bg-accent rounded-full" /> PUBLIÉ
                      </span>
                    ) : (
                      <span className="inline-flex px-2 py-1 bg-muted text-foreground/40 text-[10px] font-bold rounded ring-1 ring-border font-mono">
                        BROUILLON
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 font-medium font-mono">{f.response_count ?? 0}</td>
                  <td className="px-6 py-4 text-foreground/60">
                    {new Date(f.updated_at).toLocaleDateString("fr-FR")}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-0.5 whitespace-nowrap">
                      {/* Actions primaires visibles */}
                      <Button
                        asChild
                        size="icon"
                        variant="ghost"
                        aria-label="Éditer"
                        title="Éditer"
                      >
                        <Link to="/forms/$id/edit" params={{ id: f.id }}>
                          <Pencil className="size-4" />
                        </Link>
                      </Button>
                      <Button
                        asChild
                        size="icon"
                        variant="ghost"
                        aria-label="Voir les réponses"
                        title="Voir les réponses"
                      >
                        <Link to="/forms/$id/responses" params={{ id: f.id }}>
                          <BarChart3 className="size-4" />
                        </Link>
                      </Button>

                      {/* Menu pour les actions secondaires */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="Plus d'actions"
                            title="Plus d'actions"
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52">
                          <DropdownMenuItem onClick={() => copyLink(f.id)}>
                            <Copy className="size-4" />
                            <span>Copier le lien</span>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => window.open(`/f/${f.id}`, "_blank")}>
                            <Eye className="size-4" />
                            <span>Aperçu public</span>
                          </DropdownMenuItem>
                          {f.status === "published" ? (
                            <DropdownMenuItem
                              onClick={() => setQrFor({ id: f.id, title: f.title })}
                            >
                              <QrCode className="size-4" />
                              <span>QR Code</span>
                            </DropdownMenuItem>
                          ) : null}

                          <DropdownMenuSeparator />

                          <DropdownMenuItem
                            onClick={() => {
                              if (f.status === "published") {
                                setUnpublishTarget({ id: f.id, title: f.title });
                              } else {
                                togglePublish.mutate({ id: f.id, status: "published" });
                              }
                            }}
                          >
                            {f.status === "published" ? (
                              <>
                                <EyeOff className="size-4" />
                                <span>Dépublier</span>
                              </>
                            ) : (
                              <>
                                <Globe className="size-4" />
                                <span>Publier</span>
                              </>
                            )}
                          </DropdownMenuItem>

                          <DropdownMenuSeparator />

                          <DropdownMenuItem
                            onClick={() => setDeleteTarget({ id: f.id, title: f.title })}
                            className="text-rose-600 focus:text-rose-600 focus:bg-rose-50"
                          >
                            <Trash2 className="size-4" />
                            <span>Supprimer</span>
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={!!qrFor} onOpenChange={(o) => !o && setQrFor(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>QR Code — {qrFor?.title}</DialogTitle>
          </DialogHeader>
          {qrFor ? <FormQRCode formId={qrFor.id} formTitle={qrFor.title} /> : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce formulaire ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {deleteTarget?.title} » et toutes ses réponses seront définitivement supprimés.
              Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={delMutation.isPending}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              disabled={delMutation.isPending}
              className="bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-600"
              onClick={(e) => {
                e.preventDefault();
                if (!deleteTarget) return;
                delMutation.mutate(deleteTarget.id, {
                  onSettled: () => setDeleteTarget(null),
                });
              }}
            >
              {delMutation.isPending ? "Suppression…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!unpublishTarget} onOpenChange={(o) => !o && setUnpublishTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Dépublier ce formulaire ?</AlertDialogTitle>
            <AlertDialogDescription>
              « {unpublishTarget?.title} » ne sera plus accessible via son lien public. Vous pourrez
              le republier à tout moment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={togglePublish.isPending}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              disabled={togglePublish.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (!unpublishTarget) return;
                togglePublish.mutate(
                  { id: unpublishTarget.id, status: "draft" },
                  { onSettled: () => setUnpublishTarget(null) },
                );
              }}
            >
              {togglePublish.isPending ? "Dépublication…" : "Dépublier"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
