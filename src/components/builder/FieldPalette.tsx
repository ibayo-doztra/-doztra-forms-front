import { FIELD_TYPES, FIELD_TYPE_META } from "@/lib/field-types";
import { useBuilderStore } from "@/stores/builder-store";

export function FieldPalette() {
  const addField = useBuilderStore((s) => s.addField);
  return (
    <div className="grid grid-cols-2 gap-2">
      {FIELD_TYPES.map((type) => {
        const meta = FIELD_TYPE_META[type];
        return (
          <button
            key={type}
            onClick={() => addField(type)}
            className="p-2.5 bg-white/5 border border-white/10 rounded-lg text-xs flex items-center gap-2.5 text-left transition-all duration-150 hover:bg-white/10 hover:border-accent/50 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          >
            <span className="size-7 flex items-center justify-center rounded bg-white/10 font-mono opacity-80 shrink-0">
              {meta.icon}
            </span>
            <span className="font-medium truncate">{meta.label}</span>
          </button>
        );
      })}
    </div>
  );
}
