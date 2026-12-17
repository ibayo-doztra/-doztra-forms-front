import { z } from "zod";

// ============================================================
// Runtime validators (Zod) for persisted FormSchema
// ============================================================

export const FIELD_TYPE_VALUES = [
  "short_text",
  "paragraph",
  "email",
  "multiple_choice",
  "checkboxes",
  "dropdown",
  "rating",
  "date",
] as const;

export const VISIBILITY_OPERATORS = [
  "equals",
  "not_equals",
  "contains",
  "is_empty",
  "is_not_empty",
] as const;

export const visibilityRuleSchema = z.object({
  fieldId: z.string().max(120),
  operator: z.enum(VISIBILITY_OPERATORS),
  value: z.string().max(500).optional(),
});

export const formFieldSchema = z.object({
  id: z.string().min(1).max(120),
  type: z.enum(FIELD_TYPE_VALUES),
  label: z.string().max(300).default(""),
  description: z.string().max(1000).optional(),
  placeholder: z.string().max(300).optional(),
  required: z.boolean().default(false),
  options: z.array(z.string().max(300)).max(100).optional(),
  allowOther: z.boolean().optional(),
  otherLabel: z.string().max(120).optional(),
  max: z.number().int().min(2).max(10).optional(),
  visibleIf: visibilityRuleSchema.optional(),
});

const nullableUrl = z
  .string()
  .url()
  .max(2000)
  .nullable()
  .optional()
  .or(z.literal("").transform(() => null));

export const formBrandingSchema = z
  .object({
    logoUrl: nullableUrl,
    logoPath: z.string().max(500).nullable().optional(),
    backgroundUrl: nullableUrl,
    backgroundPath: z.string().max(500).nullable().optional(),
  })
  .strip();

export const formSettingsSchema = z
  .object({
    access: z
      .object({
        visibility: z.enum(["public", "link_only"]).default("public"),
        password: z.string().max(200).optional().default(""),
        closeAt: z.string().max(40).nullable().optional().default(null),
        captcha: z.boolean().default(false),
      })
      .strip(),
    submission: z
      .object({
        confirmationMessage: z.string().max(2000).default("Merci pour votre réponse !"),
        redirectUrl: z
          .string()
          .max(2000)
          .optional()
          .default("")
          .refine((v) => !v || /^https?:\/\//i.test(v), "URL invalide (http/https requis)"),
        allowMultiple: z.boolean().default(true),
        maxResponses: z.number().int().min(1).max(1_000_000).nullable().optional().default(null),
      })
      .strip(),
    notifications: z
      .object({
        emailOnSubmit: z.boolean().default(false),
        notifyEmail: z
          .string()
          .max(255)
          .optional()
          .default("")
          .refine((v) => !v || z.string().email().safeParse(v).success, "Email invalide"),
        webhookUrl: z
          .string()
          .max(2000)
          .optional()
          .default("")
          .refine((v) => !v || /^https?:\/\//i.test(v), "URL invalide (http/https requis)"),
      })
      .strip(),
  })
  .strip();

export const formSchemaSchema = z
  .object({
    fields: z.array(formFieldSchema).max(500).default([]),
    branding: formBrandingSchema.optional(),
    settings: formSettingsSchema.optional(),
  })
  .strip();

/**
 * Parse + normalize a persisted FormSchema (strict).
 * Throws ZodError if structurally invalid. Use on saves.
 */
export function parseFormSchema(input: unknown): FormSchema {
  return formSchemaSchema.parse(input ?? {}) as FormSchema;
}

/**
 * Lenient parse for READ paths: returns a safe normalized schema even when
 * legacy/corrupt JSON is in the DB so the UI never crashes.
 */
export function safeParseFormSchema(input: unknown): FormSchema {
  const res = formSchemaSchema.safeParse(input ?? {});
  if (res.success) return res.data as FormSchema;
  // Best-effort: keep valid fields, drop the rest.
  const raw = (input ?? {}) as { fields?: unknown[] };
  const fields = Array.isArray(raw.fields)
    ? (raw.fields
        .map((f) => formFieldSchema.safeParse(f))
        .filter((r) => r.success)
        .map((r) => (r as { data: unknown }).data) as FormField[])
    : [];
  return { fields };
}

export type FieldType =
  | "short_text"
  | "paragraph"
  | "email"
  | "multiple_choice"
  | "checkboxes"
  | "dropdown"
  | "rating"
  | "date";

export type VisibilityOperator = "equals" | "not_equals" | "contains" | "is_empty" | "is_not_empty";

export interface VisibilityRule {
  fieldId: string;
  operator: VisibilityOperator;
  value?: string;
}

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  description?: string;
  placeholder?: string;
  required: boolean;
  options?: string[]; // for choice/checkbox/dropdown
  allowOther?: boolean; // for choice/checkbox/dropdown — adds an "Other" entry with free text
  otherLabel?: string; // optional custom label, default "Autre"
  max?: number; // for rating (default 5)
  visibleIf?: VisibilityRule;
}

export interface FormBranding {
  logoUrl?: string | null;
  logoPath?: string | null;
  backgroundUrl?: string | null;
  backgroundPath?: string | null;
}

export interface FormSettings {
  access: {
    visibility: "public" | "link_only";
    password?: string;
    closeAt?: string | null;
    captcha: boolean;
  };
  submission: {
    confirmationMessage: string;
    redirectUrl?: string;
    allowMultiple: boolean;
    maxResponses?: number | null;
  };
  notifications: {
    emailOnSubmit: boolean;
    notifyEmail?: string;
    webhookUrl?: string;
  };
}

export function defaultSettings(): FormSettings {
  return {
    access: { visibility: "public", password: "", closeAt: null, captcha: false },
    submission: {
      confirmationMessage: "Merci pour votre réponse !",
      redirectUrl: "",
      allowMultiple: true,
      maxResponses: null,
    },
    notifications: { emailOnSubmit: false, notifyEmail: "", webhookUrl: "" },
  };
}

export interface FormSchema {
  fields: FormField[];
  branding?: FormBranding;
  settings?: FormSettings;
}

export const FIELD_TYPE_META: Record<
  FieldType,
  { label: string; icon: string; description: string }
> = {
  short_text: { label: "Texte court", icon: "T", description: "Réponse sur une ligne" },
  paragraph: { label: "Paragraphe", icon: "¶", description: "Réponse longue" },
  email: { label: "Email", icon: "@", description: "Adresse email validée" },
  multiple_choice: { label: "Choix multiple", icon: "◉", description: "Une seule réponse" },
  checkboxes: { label: "Cases à cocher", icon: "☑", description: "Plusieurs réponses" },
  dropdown: { label: "Liste déroulante", icon: "▾", description: "Sélection dans une liste" },
  rating: { label: "Notation", icon: "★", description: "Échelle de notation" },
  date: { label: "Date", icon: "▦", description: "Sélecteur de date" },
};

export const FIELD_TYPES: FieldType[] = [
  "short_text",
  "paragraph",
  "email",
  "multiple_choice",
  "checkboxes",
  "dropdown",
  "rating",
  "date",
];

let idCounter = 0;
function genId() {
  idCounter += 1;
  return `f_${Date.now().toString(36)}_${idCounter}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createField(type: FieldType): FormField {
  const base: FormField = {
    id: genId(),
    type,
    label: FIELD_TYPE_META[type].label,
    required: false,
  };
  if (type === "multiple_choice" || type === "checkboxes" || type === "dropdown") {
    base.options = ["Option 1", "Option 2", "Option 3"];
  }
  if (type === "rating") {
    base.max = 5;
  }
  if (type === "short_text") base.placeholder = "Votre réponse";
  if (type === "paragraph") base.placeholder = "Votre réponse détaillée";
  if (type === "email") base.placeholder = "vous@exemple.com";
  return base;
}

/** Evaluate whether a field is visible given the current values of other fields. */
export function isFieldVisible(field: FormField, values: Record<string, unknown>): boolean {
  const rule = field.visibleIf;
  if (!rule || !rule.fieldId) return true;
  const v = values[rule.fieldId];
  const asString = (x: unknown) => (x == null ? "" : String(x));
  const asArray = (x: unknown): string[] => (Array.isArray(x) ? (x as string[]) : []);
  switch (rule.operator) {
    case "equals":
      if (Array.isArray(v)) return asArray(v).includes(rule.value ?? "");
      return asString(v) === (rule.value ?? "");
    case "not_equals":
      if (Array.isArray(v)) return !asArray(v).includes(rule.value ?? "");
      return asString(v) !== (rule.value ?? "");
    case "contains":
      if (Array.isArray(v)) return asArray(v).includes(rule.value ?? "");
      return asString(v)
        .toLowerCase()
        .includes((rule.value ?? "").toLowerCase());
    case "is_empty":
      if (Array.isArray(v)) return v.length === 0;
      return asString(v).trim() === "";
    case "is_not_empty":
      if (Array.isArray(v)) return v.length > 0;
      return asString(v).trim() !== "";
  }
}

/** Build a Zod schema from a form schema. Hidden fields (per visibleIf) are excluded. */
export function buildZodSchema(schema: FormSchema, values: Record<string, unknown> = {}) {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of schema.fields) {
    if (!isFieldVisible(f, values)) continue;
    let v: z.ZodTypeAny;
    switch (f.type) {
      case "email":
        v = z.string().trim().email({ message: "Email invalide" }).max(255);
        break;
      case "short_text":
        v = z.string().trim().max(500);
        break;
      case "paragraph":
        v = z.string().trim().max(5000);
        break;
      case "multiple_choice":
      case "dropdown":
        v = z.string().max(500);
        break;
      case "checkboxes":
        v = z.array(z.string().max(500)).max(50);
        break;
      case "rating":
        v = z
          .number()
          .int()
          .min(1)
          .max(f.max ?? 5);
        break;
      case "date":
        v = z.string().max(40);
        break;
    }
    if (f.required) {
      if (f.type === "checkboxes") v = (v as z.ZodArray<z.ZodString>).min(1, { message: "Requis" });
      else if (f.type === "rating") v = (v as z.ZodNumber).min(1, { message: "Requis" });
      else v = (v as z.ZodString).min(1, { message: "Requis" });
    } else {
      v = v.optional();
    }
    shape[f.id] = v;
  }
  return z.object(shape);
}
