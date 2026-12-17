import { create } from "zustand";
import {
  type FieldType,
  type FormBranding,
  type FormField,
  type FormSchema,
  type FormSettings,
  createField,
  defaultSettings,
} from "@/lib/field-types";

interface FormMeta {
  id: string;
  title: string;
  description: string;
  status: "draft" | "published";
}

interface BuilderState {
  form: FormMeta | null;
  schema: FormSchema;
  selectedFieldId: string | null;
  dirty: boolean;

  init: (meta: FormMeta, schema: FormSchema) => void;
  setMeta: (patch: Partial<Pick<FormMeta, "title" | "description" | "status">>) => void;
  setBranding: (patch: Partial<FormBranding>) => void;
  setSettings: <K extends keyof FormSettings>(group: K, patch: Partial<FormSettings[K]>) => void;
  addField: (type: FieldType) => void;
  updateField: (id: string, patch: Partial<FormField>) => void;
  removeField: (id: string) => void;
  reorderFields: (fromId: string, toId: string) => void;
  selectField: (id: string | null) => void;
  markSaved: () => void;
}

export const useBuilderStore = create<BuilderState>((set) => ({
  form: null,
  schema: { fields: [] },
  selectedFieldId: null,
  dirty: false,

  init: (meta, schema) =>
    set({ form: meta, schema: schema ?? { fields: [] }, selectedFieldId: null, dirty: false }),

  setMeta: (patch) => set((s) => (s.form ? { form: { ...s.form, ...patch }, dirty: true } : {})),

  setBranding: (patch) =>
    set((s) => ({
      schema: { ...s.schema, branding: { ...(s.schema.branding ?? {}), ...patch } },
      dirty: true,
    })),

  setSettings: (group, patch) =>
    set((s) => {
      const current = s.schema.settings ?? defaultSettings();
      return {
        schema: {
          ...s.schema,
          settings: { ...current, [group]: { ...current[group], ...patch } },
        },
        dirty: true,
      };
    }),

  addField: (type) =>
    set((s) => {
      const field = createField(type);
      return {
        schema: { ...s.schema, fields: [...s.schema.fields, field] },
        selectedFieldId: field.id,
        dirty: true,
      };
    }),

  updateField: (id, patch) =>
    set((s) => ({
      schema: {
        ...s.schema,
        fields: s.schema.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
      },
      dirty: true,
    })),

  removeField: (id) =>
    set((s) => ({
      schema: { ...s.schema, fields: s.schema.fields.filter((f) => f.id !== id) },
      selectedFieldId: s.selectedFieldId === id ? null : s.selectedFieldId,
      dirty: true,
    })),

  reorderFields: (fromId, toId) =>
    set((s) => {
      const fields = [...s.schema.fields];
      const from = fields.findIndex((f) => f.id === fromId);
      const to = fields.findIndex((f) => f.id === toId);
      if (from === -1 || to === -1) return {};
      const [moved] = fields.splice(from, 1);
      fields.splice(to, 0, moved);
      return { schema: { ...s.schema, fields }, dirty: true };
    }),

  selectField: (id) => set({ selectedFieldId: id }),
  markSaved: () => set({ dirty: false }),
}));
