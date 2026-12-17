import { useRef, useState } from "react";
import { useBuilderStore } from "@/stores/builder-store";
import { Button } from "@/components/ui/button";
import { Image as ImageIcon, Upload, Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { removeBranding, uploadBranding } from "@/lib/api/branding";
import { useAuth } from "@/lib/api/use-auth";

const ACCEPT = "image/png,image/jpeg,image/webp,image/svg+xml";

type Kind = "logo" | "background";

interface SlotProps {
  kind: Kind;
  formId: string;
  currentUrl?: string | null;
  currentPath?: string | null;
}

function Slot({ kind, formId, currentUrl }: SlotProps) {
  const { setBranding } = useBuilderStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const isLogo = kind === "logo";
  const label = isLogo ? "Logo" : "Image d'arrière-plan";
  const maxBytes = isLogo ? 2 * 1024 * 1024 : 4 * 1024 * 1024;
  const maxLabel = isLogo ? "2 Mo" : "4 Mo";

  async function onFile(file: File) {
    if (!ACCEPT.split(",").includes(file.type)) {
      toast.error("Format non supporté (PNG, JPG, WEBP, SVG).");
      return;
    }
    if (file.size > maxBytes) {
      toast.error(`Fichier trop volumineux (max ${maxLabel}).`);
      return;
    }
    setBusy(true);
    try {
      // L'API range le fichier, remplace l'ancien et renvoie l'URL d'affichage.
      const uploaded = await uploadBranding(formId, kind, file);
      setBranding(
        isLogo
          ? { logoUrl: uploaded.url, logoPath: uploaded.path }
          : { backgroundUrl: uploaded.url, backgroundPath: uploaded.path },
      );
      toast.success(`${label} mis à jour`);
    } catch (e) {
      toast.error((e as Error).message ?? "Échec de l'envoi");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function onRemove() {
    setBusy(true);
    try {
      await removeBranding(formId, kind);
      setBranding(
        isLogo ? { logoUrl: null, logoPath: null } : { backgroundUrl: null, backgroundPath: null },
      );
      toast.success(`${label} supprimé`);
    } catch (e) {
      toast.error((e as Error).message ?? "Échec de la suppression");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex-1 min-w-0">
      <p className="text-[10px] font-mono uppercase tracking-widest text-foreground/40 mb-2">
        {label}
      </p>
      <div
        className={
          "relative rounded-lg border-2 border-dashed border-border bg-surface/40 overflow-hidden flex items-center justify-center group " +
          (isLogo ? "h-28 w-28" : "h-28 w-full")
        }
      >
        {currentUrl ? (
          <img
            src={currentUrl}
            alt={label}
            className={
              isLogo ? "max-h-full max-w-full object-contain p-2" : "h-full w-full object-cover"
            }
          />
        ) : (
          <div className="text-foreground/30 text-xs flex flex-col items-center gap-1">
            <ImageIcon className="size-5" />
            <span>{isLogo ? "Aucun logo" : "Aucune image"}</span>
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 bg-white/70 flex items-center justify-center">
            <Loader2 className="size-5 animate-spin text-foreground/60" />
          </div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
          }}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <Upload className="size-3.5" />
          {currentUrl ? "Remplacer" : "Téléverser"}
        </Button>
        {currentUrl && (
          <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onRemove}>
            <Trash2 className="size-3.5" /> Supprimer
          </Button>
        )}
      </div>
      <p className="mt-1.5 text-[11px] text-foreground/40">
        PNG, JPG, WEBP ou SVG · max {maxLabel}
      </p>
    </div>
  );
}

interface BrandingCardProps {
  formId: string;
}

export function BrandingCard({ formId }: BrandingCardProps) {
  const { schema } = useBuilderStore();
  const branding = schema.branding ?? {};
  const { user } = useAuth();

  return (
    <div className="bg-white border border-border rounded-xl shadow-md p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="font-display text-lg font-semibold tracking-tight">Apparence</h3>
          <p className="text-xs text-foreground/50 mt-0.5">
            Personnalisez votre formulaire avec un logo et une image d'arrière-plan.
          </p>
        </div>
      </div>
      {!user ? (
        <p className="text-xs text-foreground/40">Chargement…</p>
      ) : (
        <div className="flex flex-col sm:flex-row gap-6">
          <Slot
            kind="logo"
            formId={formId}
            currentUrl={branding.logoUrl}
            currentPath={branding.logoPath}
          />
          <Slot
            kind="background"
            formId={formId}
            currentUrl={branding.backgroundUrl}
            currentPath={branding.backgroundPath}
          />
        </div>
      )}
    </div>
  );
}
