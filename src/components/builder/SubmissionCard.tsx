import { useBuilderStore } from "@/stores/builder-store";
import { defaultSettings } from "@/lib/field-types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";

export function SubmissionCard() {
  const { schema, setSettings } = useBuilderStore();
  const sub = (schema.settings ?? defaultSettings()).submission;

  return (
    <div className="bg-white border border-border rounded-xl shadow-md p-6">
      <div className="mb-5">
        <h3 className="font-display text-lg font-semibold tracking-tight">Soumission</h3>
        <p className="text-xs text-foreground/50 mt-0.5">
          Comportement après l'envoi du formulaire.
        </p>
      </div>

      <div className="space-y-5">
        <div>
          <Label
            htmlFor="confirm"
            className="text-[10px] font-mono uppercase tracking-widest text-foreground/40"
          >
            Message de confirmation
          </Label>
          <Textarea
            id="confirm"
            rows={3}
            value={sub.confirmationMessage}
            onChange={(e) => setSettings("submission", { confirmationMessage: e.target.value })}
            placeholder="Merci pour votre réponse !"
            className="mt-2"
          />
        </div>

        <div>
          <Label
            htmlFor="redirect"
            className="text-[10px] font-mono uppercase tracking-widest text-foreground/40"
          >
            URL de redirection (optionnel)
          </Label>
          <Input
            id="redirect"
            type="url"
            value={sub.redirectUrl ?? ""}
            onChange={(e) => setSettings("submission", { redirectUrl: e.target.value })}
            placeholder="https://exemple.com/merci"
            className="mt-2"
          />
          <p className="text-[11px] text-foreground/40 mt-1.5">
            Si renseigné, remplace le message de confirmation.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex items-center justify-between p-3 bg-surface/40 rounded-lg border border-border">
            <div className="min-w-0 pr-4">
              <p className="text-sm font-medium">Réponses multiples</p>
              <p className="text-xs text-foreground/50 mt-0.5">
                Autoriser plusieurs envois par personne.
              </p>
            </div>
            <Switch
              checked={sub.allowMultiple}
              onCheckedChange={(v) => setSettings("submission", { allowMultiple: v })}
            />
          </div>

          <div>
            <Label
              htmlFor="maxResp"
              className="text-[10px] font-mono uppercase tracking-widest text-foreground/40"
            >
              Limite de réponses
            </Label>
            <Input
              id="maxResp"
              type="number"
              min={1}
              value={sub.maxResponses ?? ""}
              onChange={(e) =>
                setSettings("submission", {
                  maxResponses: e.target.value ? Number(e.target.value) : null,
                })
              }
              placeholder="Illimité"
              className="mt-2"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
