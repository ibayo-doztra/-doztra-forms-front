import { useState } from "react";
import { useBuilderStore } from "@/stores/builder-store";
import { defaultSettings } from "@/lib/field-types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Globe, Link2 } from "lucide-react";

export function AccessCard() {
  const { schema, setSettings } = useBuilderStore();
  const access = (schema.settings ?? defaultSettings()).access;
  const [showPwd, setShowPwd] = useState(false);

  return (
    <div className="bg-white border border-border rounded-xl shadow-md p-6">
      <div className="mb-5">
        <h3 className="font-display text-lg font-semibold tracking-tight">
          Accès & confidentialité
        </h3>
        <p className="text-xs text-foreground/50 mt-0.5">
          Qui peut accéder au formulaire et dans quelles conditions.
        </p>
      </div>

      <div className="space-y-5">
        <div>
          <p className="text-[10px] font-mono uppercase tracking-widest text-foreground/40 mb-2">
            Visibilité
          </p>
          <RadioGroup
            value={access.visibility}
            onValueChange={(v) =>
              setSettings("access", { visibility: v as "public" | "link_only" })
            }
            className="grid grid-cols-1 sm:grid-cols-2 gap-2"
          >
            <label className="flex items-start gap-3 p-3 border border-border rounded-lg cursor-pointer hover:border-accent/50 transition-colors">
              <RadioGroupItem value="public" id="vis-public" className="mt-1" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <Globe className="size-3.5" /> Public
                </div>
                <p className="text-xs text-foreground/50 mt-0.5">
                  Indexable, partageable largement.
                </p>
              </div>
            </label>
            <label className="flex items-start gap-3 p-3 border border-border rounded-lg cursor-pointer hover:border-accent/50 transition-colors">
              <RadioGroupItem value="link_only" id="vis-link" className="mt-1" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <Link2 className="size-3.5" /> Lien uniquement
                </div>
                <p className="text-xs text-foreground/50 mt-0.5">
                  Accessible seulement via l'URL directe.
                </p>
              </div>
            </label>
          </RadioGroup>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <Label
              htmlFor="pwd"
              className="text-[10px] font-mono uppercase tracking-widest text-foreground/40"
            >
              Mot de passe (optionnel)
            </Label>
            <div className="mt-2 relative">
              <Input
                id="pwd"
                type={showPwd ? "text" : "password"}
                value={access.password ?? ""}
                onChange={(e) => setSettings("access", { password: e.target.value })}
                placeholder="Laisser vide pour désactiver"
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
                aria-label={showPwd ? "Masquer" : "Afficher"}
              >
                {showPwd ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
              </Button>
            </div>
          </div>

          <div>
            <Label
              htmlFor="closeAt"
              className="text-[10px] font-mono uppercase tracking-widest text-foreground/40"
            >
              Date de fermeture
            </Label>
            <Input
              id="closeAt"
              type="datetime-local"
              value={access.closeAt ?? ""}
              onChange={(e) => setSettings("access", { closeAt: e.target.value || null })}
              className="mt-2"
            />
          </div>
        </div>

        <div className="flex items-center justify-between p-3 bg-surface/40 rounded-lg border border-border">
          <div className="min-w-0 pr-4">
            <p className="text-sm font-medium">Protection captcha</p>
            <p className="text-xs text-foreground/50 mt-0.5">
              Limite les soumissions automatisées par des bots.
            </p>
          </div>
          <Switch
            checked={access.captcha}
            onCheckedChange={(v) => setSettings("access", { captcha: v })}
          />
        </div>
      </div>
    </div>
  );
}
