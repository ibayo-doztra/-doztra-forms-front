import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { deleteForm, getMyForm, saveForm, setFormStatus } from "@/lib/forms.functions";
import { useBuilderStore } from "@/stores/builder-store";
import { FieldPalette } from "@/components/builder/FieldPalette";
import { Canvas } from "@/components/builder/Canvas";
import { PropertiesPanel } from "@/components/builder/PropertiesPanel";
import { LivePreview } from "@/components/builder/LivePreview";
import { BrandingCard } from "@/components/builder/BrandingCard";
import { AccessCard } from "@/components/builder/AccessCard";
import { SubmissionCard } from "@/components/builder/SubmissionCard";
import { NotificationsCard } from "@/components/builder/NotificationsCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RichTextEditor } from "@/components/builder/RichTextEditor";
import { Copy, ExternalLink, Eye, Loader2, QrCode, Save, Trash2 } from "lucide-react";
import { Separator } from "@/components/ui/separator";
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
import type { FormSchema } from "@/lib/field-types";

export const Route = createFileRoute("/_authenticated/forms/$id/edit")({
  head: () => ({ meta: [{ title: "Éditer — Doztra Forms" }] }),
  component: EditFormPage,
});

function EditFormPage() {
  const { id } = Route.useParams();

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [qrOpen, setQrOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const getFn = useServerFn(getMyForm);
  const saveFn = useServerFn(saveForm);
  const statusFn = useServerFn(setFormStatus);
  const deleteFn = useServerFn(deleteForm);

  const { data: form } = useQuery({
    queryKey: ["form", id],
    queryFn: () => getFn({ data: { id } }),
  });

  const { init, form: storeForm, schema, dirty, markSaved, setMeta } = useBuilderStore();

  // initialize store when form loads
  const initedRef = useRef<string | null>(null);
  useEffect(() => {
    if (form && initedRef.current !== form.id) {
      init(
        {
          id: form.id,
          title: form.title,
          description: form.description,
          status: form.status,
        },
        form.schema as unknown as FormSchema,
      );
      initedRef.current = form.id;
    }
  }, [form, init]);

  const saveMutation = useMutation({
    mutationFn: () => {
      if (!storeForm) return Promise.resolve({ ok: true });
      return saveFn({
        data: {
          id: storeForm.id,
          title: storeForm.title,
          description: storeForm.description,
          schema,
        },
      });
    },
    onSuccess: () => {
      markSaved();
      queryClient.invalidateQueries({ queryKey: ["forms"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // Debounced autosave
  useEffect(() => {
    if (!dirty || !storeForm) return;
    const t = setTimeout(() => saveMutation.mutate(), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, storeForm?.title, storeForm?.description, schema]);

  const publishMutation = useMutation({
    mutationFn: (status: "draft" | "published") => statusFn({ data: { id, status } }),
    onSuccess: (_d, status) => {
      setMeta({ status });
      queryClient.invalidateQueries({ queryKey: ["forms"] });
      queryClient.invalidateQueries({ queryKey: ["form", id] });
      if (status === "published") {
        const url = `${window.location.origin}/f/${id}`;
        navigator.clipboard.writeText(url);
        toast.success("Publié ! Lien copié dans le presse-papiers.");
      } else {
        toast.success("Formulaire dépublié");
      }
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteFn({ data: { id } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["forms"] });
      toast.success("Formulaire supprimé");
      setDeleteOpen(false);
      navigate({ to: "/forms" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!storeForm) {
    return <div className="text-foreground/40 text-sm">Chargement…</div>;
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Toolbar */}
      <div className="bg-white border border-border rounded-xl shadow-md overflow-hidden">
        {/* Zone 1 — Titre + statut + action primaire */}
        <div className="p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_auto] gap-4 md:items-start">
            <div className="min-w-0">
              <Input
                value={storeForm.title}
                onChange={(e) => setMeta({ title: e.target.value })}
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground border-0 shadow-none px-0 py-1 h-auto focus-visible:ring-0 placeholder:text-foreground/30 truncate"
                placeholder="Titre du formulaire"
              />
              <div className="mt-1 flex items-center gap-2">
                <span
                  className={`size-1.5 rounded-full ${
                    dirty
                      ? "bg-amber-500"
                      : saveMutation.isPending
                        ? "bg-sky-500 animate-pulse"
                        : "bg-emerald-500"
                  }`}
                />
                <span className="text-[10px] font-mono uppercase tracking-widest text-foreground/40">
                  {dirty
                    ? "Modifications non sauvegardées"
                    : saveMutation.isPending
                      ? "Sauvegarde…"
                      : "Sauvegardé"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-3 shrink-0">
              {storeForm.status === "published" ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-accent/5 text-accent text-[10px] font-bold rounded-full ring-1 ring-accent/15 font-mono">
                  <span className="size-1.5 bg-accent rounded-full" /> PUBLIÉ
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-muted text-foreground/55 text-[10px] font-bold rounded-full ring-1 ring-border font-mono">
                  <span className="size-1.5 bg-foreground/30 rounded-full" /> BROUILLON
                </span>
              )}
              {storeForm.status === "published" ? (
                <Button size="sm" variant="outline" onClick={() => publishMutation.mutate("draft")}>
                  Dépublier
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="bg-accent hover:bg-accent/90 text-accent-foreground"
                  onClick={() => publishMutation.mutate("published")}
                  disabled={schema.fields.length === 0}
                >
                  Publier
                </Button>
              )}
              <Separator orientation="vertical" className="h-6 mx-1 hidden sm:block" />
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDeleteOpen(true)}
                className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive gap-1.5"
                title="Supprimer le formulaire"
              >
                <Trash2 className="size-4" />
                <span className="hidden sm:inline">Supprimer</span>
              </Button>
            </div>
          </div>

          {/* Zone 2 — Description riche, pleine largeur */}
          <div className="mt-4 pt-4 border-t border-border/70">
            <RichTextEditor
              value={storeForm.description}
              onChange={(v) => setMeta({ description: v })}
              placeholder="Ajouter une description (optionnel)"
            />
          </div>
        </div>

        {/* Zone 3 — Barre d'actions secondaires */}
        <div className="bg-surface/50 border-t border-border px-5 sm:px-6 py-3 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white rounded-lg p-1 ring-1 ring-border">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 px-2.5 btn-doztra-ghost"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
            >
              <Save className="size-4" />
              <span className="hidden sm:inline">Sauvegarder</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 px-2.5 btn-doztra-ghost"
              onClick={async () => {
                if (dirty) {
                  try {
                    await saveMutation.mutateAsync();
                  } catch {
                    return;
                  }
                }
                window.open(`/forms/${id}/test`, "_blank");
              }}
            >
              <Eye className="size-4" />
              <span className="hidden sm:inline">Tester</span>
            </Button>
          </div>

          {storeForm.status === "published" ? (
            <>
              <Separator orientation="vertical" className="h-6 mx-1 hidden sm:block" />
              <div className="flex items-center gap-1 bg-white rounded-lg p-1 ring-1 ring-border ml-auto sm:ml-0">
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 px-2.5 btn-doztra-ghost"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/f/${id}`);
                    toast.success("Lien copié");
                  }}
                  title="Copier le lien public"
                >
                  <Copy className="size-4" />
                  <span className="hidden md:inline">Lien</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 px-2.5 btn-doztra-ghost"
                  onClick={() => window.open(`/f/${id}`, "_blank")}
                  title="Ouvrir l'aperçu public"
                >
                  <ExternalLink className="size-4" />
                  <span className="hidden md:inline">Aperçu</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5 px-2.5 btn-doztra-ghost"
                  onClick={() => setQrOpen(true)}
                  title="Afficher le QR Code"
                >
                  <QrCode className="size-4" />
                  <span className="hidden md:inline">QR Code</span>
                </Button>
              </div>
            </>
          ) : null}
        </div>
      </div>

      <Tabs defaultValue="builder" className="w-full">
        <TabsList className="h-10 p-1">
          <TabsTrigger value="builder" className="px-4">
            Constructeur
          </TabsTrigger>
          <TabsTrigger value="settings" className="px-4">
            Paramètres
          </TabsTrigger>
        </TabsList>

        <TabsContent value="builder" className="mt-4 space-y-6">
          {/* Builder split view */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[600px]">
            {/* Left: navy editor */}
            <div className="rounded-xl overflow-hidden border border-border shadow-md bg-navy text-white flex flex-col">
              <div className="px-5 py-4 border-b border-white/10 space-y-3">
                <p className="label-eyebrow opacity-50">Champs disponibles</p>
                <FieldPalette />
              </div>
              <div className="px-5 py-4 flex-1 overflow-y-auto space-y-3">
                <p className="label-eyebrow opacity-50">Structure du formulaire</p>
                <Canvas />
              </div>
            </div>
            {/* Right: live preview / properties */}
            <div className="rounded-xl overflow-hidden border border-border shadow-md bg-white flex flex-col">
              <PropertiesPanel />
              <div className="border-t border-border px-6 py-4 flex-1 overflow-y-auto space-y-3">
                <p className="label-eyebrow text-foreground/30">Aperçu temps réel</p>
                <LivePreview />
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="settings" className="mt-4 space-y-6">
          <BrandingCard formId={id} />
          <AccessCard />
          <SubmissionCard />
          <NotificationsCard />
        </TabsContent>
      </Tabs>

      <div className="flex justify-between items-center text-xs text-foreground/40">
        <Link to="/forms" className="hover:text-accent">
          ← Retour à la liste
        </Link>
        <Link to="/forms/$id/responses" params={{ id }} className="hover:text-accent">
          Voir les réponses →
        </Link>
      </div>

      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>QR Code — {storeForm.title}</DialogTitle>
          </DialogHeader>
          <FormQRCode formId={id} formTitle={storeForm.title} />
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(o) => !deleteMutation.isPending && setDeleteOpen(o)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce formulaire ?</AlertDialogTitle>
            <AlertDialogDescription>
              Cette action est irréversible. Le formulaire « {storeForm.title} » et toutes ses
              réponses associées seront définitivement supprimés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                deleteMutation.mutate();
              }}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-1.5" />
                  Suppression…
                </>
              ) : (
                <>
                  <Trash2 className="size-4 mr-1.5" />
                  Supprimer
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
