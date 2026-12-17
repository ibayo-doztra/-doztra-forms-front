import { useBuilderStore } from "@/stores/builder-store";
import { defaultSettings } from "@/lib/field-types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function NotificationsCard() {
  const { schema, setSettings } = useBuilderStore();
  const notif = (schema.settings ?? defaultSettings()).notifications;

  return (
    <div className="bg-white border border-border rounded-xl shadow-md p-6">
      <div className="mb-5">
        <h3 className="font-display text-lg font-semibold tracking-tight">Notifications</h3>
        <p className="text-xs text-foreground/50 mt-0.5">
          Soyez prévenu à chaque nouvelle réponse.
        </p>
      </div>

      <div className="space-y-5">
        <div className="flex items-center justify-between p-3 bg-surface/40 rounded-lg border border-border">
          <div className="min-w-0 pr-4">
            <p className="text-sm font-medium">Email à chaque réponse</p>
            <p className="text-xs text-foreground/50 mt-0.5">
              Recevez un email dès qu'un répondant soumet le formulaire.
            </p>
          </div>
          <Switch
            checked={notif.emailOnSubmit}
            onCheckedChange={(v) => setSettings("notifications", { emailOnSubmit: v })}
          />
        </div>

        {notif.emailOnSubmit && (
          <div>
            <Label
              htmlFor="notifEmail"
              className="text-[10px] font-mono uppercase tracking-widest text-foreground/40"
            >
              Adresse de notification
            </Label>
            <Input
              id="notifEmail"
              type="email"
              value={notif.notifyEmail ?? ""}
              onChange={(e) => setSettings("notifications", { notifyEmail: e.target.value })}
              placeholder="vous@exemple.com"
              className="mt-2"
            />
          </div>
        )}

        <div>
          <Label
            htmlFor="webhook"
            className="text-[10px] font-mono uppercase tracking-widest text-foreground/40"
          >
            Webhook (optionnel)
          </Label>
          <Input
            id="webhook"
            type="url"
            value={notif.webhookUrl ?? ""}
            onChange={(e) => setSettings("notifications", { webhookUrl: e.target.value })}
            placeholder="https://exemple.com/api/webhook"
            className="mt-2 font-mono text-xs"
          />
          <p className="text-[11px] text-foreground/40 mt-1.5">
            POST JSON <code className="font-mono">{`{ form_id, response_id, data }`}</code> à chaque
            réponse.
          </p>
        </div>
      </div>
    </div>
  );
}
