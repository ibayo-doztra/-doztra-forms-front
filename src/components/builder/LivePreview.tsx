import { useState } from "react";
import { useBuilderStore } from "@/stores/builder-store";
import { FieldRenderer } from "@/components/public-form/FieldRenderer";
import { isFieldVisible } from "@/lib/field-types";
import { sanitizeHtml, isHtmlEmpty } from "@/lib/sanitize-html";

export function LivePreview() {
  const { schema, form } = useBuilderStore();
  const branding = schema.branding ?? {};
  const [values, setValues] = useState<Record<string, unknown>>({});
  const visibleFields = schema.fields.filter((f) => isFieldVisible(f, values));
  return (
    <div
      className="rounded-lg -mx-2 px-4 py-6 sm:px-6 sm:py-8 bg-cover bg-center relative"
      style={
        branding.backgroundUrl ? { backgroundImage: `url(${branding.backgroundUrl})` } : undefined
      }
    >
      {branding.backgroundUrl && <div className="absolute inset-0 bg-white/75 rounded-lg" />}
      <div className="relative max-w-md mx-auto space-y-6">
        {branding.logoUrl && (
          <img src={branding.logoUrl} alt="Logo" className="h-14 w-auto object-contain" />
        )}
        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold tracking-tight">
            {form?.title || "Sans titre"}
          </h2>
          {!isHtmlEmpty(form?.description) && (
            <div
              className="rich-text text-sm text-foreground/60"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(form?.description ?? "") }}
            />
          )}
        </div>
        {schema.fields.length === 0 ? (
          <p className="text-sm text-foreground/30 italic">
            Ajoutez des champs pour voir l'aperçu.
          </p>
        ) : (
          <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
            {visibleFields.map((f) => (
              <FieldRenderer
                key={f.id}
                field={f}
                value={values[f.id]}
                onChange={(v) => setValues((prev) => ({ ...prev, [f.id]: v }))}
              />
            ))}
            <button
              type="button"
              className="w-full py-3 bg-navy text-white rounded-lg text-sm font-semibold hover:bg-navy/90 transition-colors"
            >
              Envoyer
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
