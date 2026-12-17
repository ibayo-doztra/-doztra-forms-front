import { useId, useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Star } from "lucide-react";
import type { FormField } from "@/lib/field-types";

interface Props {
  field: FormField;
  value?: unknown;
  onChange?: (value: unknown) => void;
  error?: string;
  disabled?: boolean;
}

const OTHER_SENTINEL = "__other__";

export function FieldRenderer({ field, value, onChange, error, disabled }: Props) {
  const id = useId();
  const otherLabel = field.otherLabel?.trim() || "Autre";

  const labelEl = (
    <div className="flex items-baseline justify-between gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-foreground">
        {field.label}
        {field.required && (
          <span className="text-accent ml-1" aria-hidden>
            *
          </span>
        )}
      </label>
      {error ? <span className="text-[11px] text-rose-500 font-medium">{error}</span> : null}
    </div>
  );

  let control: React.ReactNode;
  switch (field.type) {
    case "short_text":
      control = (
        <Input
          id={id}
          required={field.required}
          disabled={disabled}
          value={(value as string) ?? ""}
          placeholder={field.placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          aria-invalid={!!error}
        />
      );
      break;
    case "email":
      control = (
        <Input
          id={id}
          type="email"
          required={field.required}
          disabled={disabled}
          value={(value as string) ?? ""}
          placeholder={field.placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          aria-invalid={!!error}
        />
      );
      break;
    case "paragraph":
      control = (
        <Textarea
          id={id}
          required={field.required}
          disabled={disabled}
          rows={4}
          value={(value as string) ?? ""}
          placeholder={field.placeholder}
          onChange={(e) => onChange?.(e.target.value)}
          aria-invalid={!!error}
        />
      );
      break;
    case "date":
      control = (
        <Input
          id={id}
          type="date"
          required={field.required}
          disabled={disabled}
          value={(value as string) ?? ""}
          onChange={(e) => onChange?.(e.target.value)}
          aria-invalid={!!error}
        />
      );
      break;
    case "dropdown":
      control = (
        <DropdownControl
          id={id}
          field={field}
          value={(value as string) ?? ""}
          onChange={(v) => onChange?.(v)}
          disabled={disabled}
          error={!!error}
          otherLabel={otherLabel}
        />
      );
      break;
    case "multiple_choice":
      control = (
        <MultipleChoiceControl
          field={field}
          value={(value as string) ?? ""}
          onChange={(v) => onChange?.(v)}
          disabled={disabled}
          otherLabel={otherLabel}
        />
      );
      break;
    case "checkboxes": {
      control = (
        <CheckboxesControl
          field={field}
          value={(value as string[]) ?? []}
          onChange={(v) => onChange?.(v)}
          disabled={disabled}
          otherLabel={otherLabel}
        />
      );
      break;
    }
    case "rating": {
      const max = field.max ?? 5;
      const v = (value as number) ?? 0;
      control = (
        <div className="flex gap-2" role="radiogroup" aria-label={field.label}>
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              disabled={disabled}
              onClick={() => onChange?.(n)}
              aria-label={`Note ${n} sur ${max}`}
              className={`size-10 rounded-lg border flex items-center justify-center transition-all ${
                n <= v
                  ? "bg-accent border-accent text-accent-foreground"
                  : "border-border text-foreground/30 hover:border-accent/40"
              }`}
            >
              <Star className="size-4" fill={n <= v ? "currentColor" : "none"} />
            </button>
          ))}
        </div>
      );
      break;
    }
  }

  return (
    <div className="space-y-2">
      {labelEl}
      {control}
    </div>
  );
}

/* -------- Multiple choice (radio) with optional "Other" -------- */
function MultipleChoiceControl({
  field,
  value,
  onChange,
  disabled,
  otherLabel,
}: {
  field: FormField;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  otherLabel: string;
}) {
  const options = field.options ?? [];
  const isStandard = options.includes(value);
  const initialOther = !isStandard && value !== "";
  const [otherActive, setOtherActive] = useState(initialOther);
  const [otherText, setOtherText] = useState(initialOther ? value : "");

  useEffect(() => {
    if (isStandard && otherActive) setOtherActive(false);
  }, [isStandard, otherActive]);

  return (
    <RadioGroup
      disabled={disabled}
      value={otherActive ? OTHER_SENTINEL : value}
      onValueChange={(v) => {
        if (v === OTHER_SENTINEL) {
          setOtherActive(true);
          onChange(otherText);
        } else {
          setOtherActive(false);
          onChange(v);
        }
      }}
      className="space-y-2"
    >
      {options.map((opt) => {
        const checked = !otherActive && value === opt;
        return (
          <label
            key={opt}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 cursor-pointer transition-all ${
              checked
                ? "border-accent bg-accent/10 ring-2 ring-accent/20"
                : "border-border hover:border-accent/40 hover:bg-surface"
            }`}
          >
            <span
              className={`relative flex items-center justify-center size-5 rounded-full border-2 shrink-0 ${checked ? "border-accent" : "border-foreground/30"}`}
            >
              <RadioGroupItem value={opt} className="sr-only" />
              {checked && <span className="size-2.5 rounded-full bg-accent" />}
            </span>
            <span className="text-sm font-medium">{opt}</span>
          </label>
        );
      })}

      {field.allowOther && (
        <div
          className={`rounded-xl border-2 transition-all ${
            otherActive
              ? "border-accent bg-accent/10 ring-2 ring-accent/20"
              : "border-border hover:border-accent/40 hover:bg-surface"
          }`}
        >
          <label className="flex items-center gap-3 px-4 py-3 cursor-pointer">
            <span
              className={`relative flex items-center justify-center size-5 rounded-full border-2 shrink-0 ${otherActive ? "border-accent" : "border-foreground/30"}`}
            >
              <RadioGroupItem value={OTHER_SENTINEL} className="sr-only" />
              {otherActive && <span className="size-2.5 rounded-full bg-accent" />}
            </span>
            <span className="text-sm font-medium">{otherLabel}</span>
          </label>
          {otherActive && (
            <div className="px-4 pb-3">
              <Input
                autoFocus
                disabled={disabled}
                value={otherText}
                placeholder="Précisez votre réponse"
                onChange={(e) => {
                  setOtherText(e.target.value);
                  onChange(e.target.value);
                }}
              />
            </div>
          )}
        </div>
      )}
    </RadioGroup>
  );
}

/* -------- Checkboxes with optional "Other" -------- */
function CheckboxesControl({
  field,
  value,
  onChange,
  disabled,
  otherLabel,
}: {
  field: FormField;
  value: string[];
  onChange: (v: string[]) => void;
  disabled?: boolean;
  otherLabel: string;
}) {
  const options = field.options ?? [];
  const standardSelected = value.filter((v) => options.includes(v));
  const initialOtherEntry = value.find((v) => !options.includes(v));
  const [otherActive, setOtherActive] = useState(initialOtherEntry !== undefined);
  const [otherText, setOtherText] = useState(initialOtherEntry ?? "");

  function commit(nextStandard: string[], active: boolean, text: string) {
    const next = [...nextStandard];
    if (active && text.trim() !== "") next.push(text);
    onChange(next);
  }

  return (
    <div className="grid sm:grid-cols-2 gap-2">
      {options.map((opt) => {
        const checked = standardSelected.includes(opt);
        return (
          <label
            key={opt}
            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border bg-surface cursor-pointer transition-all ${
              checked ? "border-accent bg-accent/10" : "border-border hover:border-accent/40"
            }`}
          >
            <Checkbox
              checked={checked}
              disabled={disabled}
              className="size-5 rounded-md data-[state=checked]:bg-accent data-[state=checked]:border-accent"
              onCheckedChange={(c) => {
                const nextStd = c
                  ? [...standardSelected, opt]
                  : standardSelected.filter((x) => x !== opt);
                commit(nextStd, otherActive, otherText);
              }}
            />
            <span className="text-sm">{opt}</span>
          </label>
        );
      })}

      {field.allowOther && (
        <div
          className={`sm:col-span-2 rounded-lg border transition-all ${
            otherActive
              ? "border-accent bg-accent/10"
              : "border-border hover:border-accent/40 bg-surface"
          }`}
        >
          <label className="flex items-center gap-2.5 px-3 py-2.5 cursor-pointer">
            <Checkbox
              checked={otherActive}
              disabled={disabled}
              className="size-5 rounded-md data-[state=checked]:bg-accent data-[state=checked]:border-accent"
              onCheckedChange={(c) => {
                const active = !!c;
                setOtherActive(active);
                commit(standardSelected, active, otherText);
              }}
            />
            <span className="text-sm">{otherLabel}</span>
          </label>
          {otherActive && (
            <div className="px-3 pb-3">
              <Input
                autoFocus
                disabled={disabled}
                value={otherText}
                placeholder="Précisez votre réponse"
                onChange={(e) => {
                  setOtherText(e.target.value);
                  commit(standardSelected, true, e.target.value);
                }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* -------- Dropdown with optional "Other" -------- */
function DropdownControl({
  id,
  field,
  value,
  onChange,
  disabled,
  error,
  otherLabel,
}: {
  id: string;
  field: FormField;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  error?: boolean;
  otherLabel: string;
}) {
  const options = field.options ?? [];
  const isStandard = options.includes(value);
  const initialOther = !isStandard && value !== "";
  const [otherActive, setOtherActive] = useState(initialOther);
  const [otherText, setOtherText] = useState(initialOther ? value : "");

  useEffect(() => {
    if (isStandard && otherActive) setOtherActive(false);
  }, [isStandard, otherActive]);

  return (
    <div className="space-y-2">
      <Select
        disabled={disabled}
        value={otherActive ? OTHER_SENTINEL : value}
        onValueChange={(v) => {
          if (v === OTHER_SENTINEL) {
            setOtherActive(true);
            onChange(otherText);
          } else {
            setOtherActive(false);
            onChange(v);
          }
        }}
      >
        <SelectTrigger id={id} aria-invalid={error}>
          <SelectValue placeholder="Sélectionnez…" />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt} value={opt}>
              {opt}
            </SelectItem>
          ))}
          {field.allowOther && <SelectItem value={OTHER_SENTINEL}>{otherLabel}…</SelectItem>}
        </SelectContent>
      </Select>
      {otherActive && (
        <Input
          autoFocus
          disabled={disabled}
          value={otherText}
          placeholder="Précisez votre réponse"
          onChange={(e) => {
            setOtherText(e.target.value);
            onChange(e.target.value);
          }}
        />
      )}
    </div>
  );
}
