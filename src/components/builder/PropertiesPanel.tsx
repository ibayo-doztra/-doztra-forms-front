import { useBuilderStore } from "@/stores/builder-store";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, X, Trash2 } from "lucide-react";
import type { FormField, VisibilityOperator, VisibilityRule } from "@/lib/field-types";

const TEXT_LIKE = ["short_text", "paragraph", "email"] as const;
const CHOICE_LIKE = ["multiple_choice", "dropdown", "checkboxes"] as const;

export function PropertiesPanel() {
  const { schema, selectedFieldId, updateField } = useBuilderStore();
  const field = schema.fields.find((f) => f.id === selectedFieldId);

  if (!field) {
    return (
      <div className="p-6 border-b border-border">
        <p className="text-[10px] uppercase tracking-widest font-mono text-foreground/30 mb-2">
          Propriétés
        </p>
        <p className="text-sm text-foreground/40">
          Sélectionnez un champ dans l'éditeur pour modifier ses propriétés.
        </p>
      </div>
    );
  }

  const update = (patch: Partial<FormField>) => updateField(field.id, patch);
  const hasOptions =
    field.type === "multiple_choice" || field.type === "checkboxes" || field.type === "dropdown";

  return (
    <div className="p-6 border-b border-border space-y-4">
      <p className="text-[10px] uppercase tracking-widest font-mono text-foreground/30">
        Propriétés du champ
      </p>
      <div className="space-y-2">
        <Label htmlFor="prop-label" className="text-xs">
          Libellé
        </Label>
        <Input
          id="prop-label"
          value={field.label}
          onChange={(e) => update({ label: e.target.value })}
        />
      </div>
      {(field.type === "short_text" || field.type === "paragraph" || field.type === "email") && (
        <div className="space-y-2">
          <Label htmlFor="prop-ph" className="text-xs">
            Placeholder
          </Label>
          <Input
            id="prop-ph"
            value={field.placeholder ?? ""}
            onChange={(e) => update({ placeholder: e.target.value })}
          />
        </div>
      )}
      {field.type === "rating" && (
        <div className="space-y-2">
          <Label htmlFor="prop-max" className="text-xs">
            Note maximale
          </Label>
          <Input
            id="prop-max"
            type="number"
            min={2}
            max={10}
            value={field.max ?? 5}
            onChange={(e) =>
              update({ max: Math.max(2, Math.min(10, Number(e.target.value) || 5)) })
            }
          />
        </div>
      )}
      {hasOptions && (
        <div className="space-y-2">
          <Label className="text-xs">Options</Label>
          <div className="space-y-2">
            {(field.options ?? []).map((opt, i) => (
              <div key={i} className="flex gap-2">
                <Input
                  value={opt}
                  onChange={(e) => {
                    const next = [...(field.options ?? [])];
                    next[i] = e.target.value;
                    update({ options: next });
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Supprimer l'option"
                  onClick={() => {
                    const next = (field.options ?? []).filter((_, j) => j !== i);
                    update({ options: next });
                  }}
                >
                  <X className="size-4" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() =>
                update({
                  options: [...(field.options ?? []), `Option ${(field.options?.length ?? 0) + 1}`],
                })
              }
            >
              <Plus className="size-4" /> Ajouter une option
            </Button>
          </div>

          <div className="pt-3 space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="prop-other" className="text-xs">
                Autoriser une réponse personnalisée
              </Label>
              <Switch
                id="prop-other"
                checked={!!field.allowOther}
                onCheckedChange={(v) => update({ allowOther: v })}
              />
            </div>
            {field.allowOther && (
              <Input
                value={field.otherLabel ?? ""}
                placeholder="Libellé (par défaut : Autre)"
                onChange={(e) => update({ otherLabel: e.target.value })}
              />
            )}
          </div>
        </div>
      )}
      <div className="flex items-center justify-between pt-2">
        <Label htmlFor="prop-req" className="text-xs">
          Champ requis
        </Label>
        <Switch
          id="prop-req"
          checked={field.required}
          onCheckedChange={(v) => update({ required: v })}
        />
      </div>

      <VisibilityRuleEditor
        field={field}
        allFields={schema.fields}
        onChange={(rule) => update({ visibleIf: rule })}
      />

      {/* unused but keep available */}
      <div className="hidden">
        <Textarea />
      </div>
    </div>
  );
}

function VisibilityRuleEditor({
  field,
  allFields,
  onChange,
}: {
  field: FormField;
  allFields: FormField[];
  onChange: (rule: VisibilityRule | undefined) => void;
}) {
  const idx = allFields.findIndex((f) => f.id === field.id);
  const candidates = allFields
    .slice(0, idx)
    .filter((f) => [...TEXT_LIKE, ...CHOICE_LIKE].includes(f.type as never));

  const rule = field.visibleIf;
  const source = rule ? allFields.find((f) => f.id === rule.fieldId) : undefined;
  const sourceIsChoice = source && CHOICE_LIKE.includes(source.type as never);
  const sourceIsText = source && TEXT_LIKE.includes(source.type as never);

  return (
    <div className="pt-4 border-t border-border space-y-3">
      <p className="text-[10px] uppercase tracking-widest font-mono text-foreground/30">
        Logique d'affichage
      </p>
      {candidates.length === 0 ? (
        <p className="text-xs text-foreground/40">
          Ajoutez d'abord un champ avant celui-ci pour pouvoir l'utiliser comme déclencheur.
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <Label className="text-xs">Afficher si le champ</Label>
            <Select
              value={rule?.fieldId ?? ""}
              onValueChange={(v) =>
                onChange({
                  fieldId: v,
                  operator: "equals",
                  value: "",
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Choisir un champ…" />
              </SelectTrigger>
              <SelectContent>
                {candidates.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {rule && source && (
            <>
              <div className="space-y-2">
                <Label className="text-xs">Condition</Label>
                <Select
                  value={rule.operator}
                  onValueChange={(v) => onChange({ ...rule, operator: v as VisibilityOperator })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="equals">est égal à</SelectItem>
                    <SelectItem value="not_equals">est différent de</SelectItem>
                    {sourceIsChoice && <SelectItem value="contains">contient</SelectItem>}
                    {sourceIsText && <SelectItem value="contains">contient le texte</SelectItem>}
                    <SelectItem value="is_empty">est vide</SelectItem>
                    <SelectItem value="is_not_empty">n'est pas vide</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {rule.operator !== "is_empty" && rule.operator !== "is_not_empty" && (
                <div className="space-y-2">
                  <Label className="text-xs">Valeur</Label>
                  {source.options && source.options.length > 0 ? (
                    <Select
                      value={rule.value ?? ""}
                      onValueChange={(v) => onChange({ ...rule, value: v })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choisir une option…" />
                      </SelectTrigger>
                      <SelectContent>
                        {source.options.map((opt) => (
                          <SelectItem key={opt} value={opt}>
                            {opt}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      value={rule.value ?? ""}
                      onChange={(e) => onChange({ ...rule, value: e.target.value })}
                    />
                  )}
                </div>
              )}

              <Button
                variant="ghost"
                size="sm"
                className="text-rose-500 hover:text-rose-600 hover:bg-rose-50 -ml-2"
                onClick={() => onChange(undefined)}
              >
                <Trash2 className="size-4" /> Supprimer la règle
              </Button>
            </>
          )}
        </>
      )}
    </div>
  );
}
