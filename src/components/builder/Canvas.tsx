import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2 } from "lucide-react";
import { useBuilderStore } from "@/stores/builder-store";
import { FIELD_TYPE_META, type FormField } from "@/lib/field-types";

export function Canvas() {
  const { schema, reorderFields, selectField, selectedFieldId, removeField } = useBuilderStore();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    reorderFields(String(active.id), String(over.id));
    // arrayMove just to type-check util import
    void arrayMove;
  }

  if (schema.fields.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-white/20 bg-white/5 p-8 text-center text-xs text-white/40">
        Cliquez sur un champ ci-dessus pour l'ajouter au formulaire.
      </div>
    );
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext
        items={schema.fields.map((f) => f.id)}
        strategy={verticalListSortingStrategy}
      >
        <ul className="space-y-2">
          {schema.fields.map((f, idx) => (
            <SortableItem
              key={f.id}
              field={f}
              index={idx}
              selected={selectedFieldId === f.id}
              onSelect={() => selectField(f.id)}
              onRemove={() => removeField(f.id)}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableItem({
  field,
  index,
  selected,
  onSelect,
  onRemove,
}: {
  field: FormField;
  index: number;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: field.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };
  const meta = FIELD_TYPE_META[field.type];
  return (
    <li
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
        selected
          ? "bg-accent/20 border-accent/40 ring-1 ring-accent/40"
          : "bg-white/5 border-white/10 hover:bg-white/10"
      }`}
    >
      <button
        {...attributes}
        {...listeners}
        className="touch-none text-white/30 hover:text-white/70 cursor-grab"
        aria-label="Réorganiser"
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="size-4" />
      </button>
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-mono opacity-50">
          {String(index + 1).padStart(2, "0")} · {meta.label}
        </p>
        <p className="text-sm truncate">
          {field.label}
          {field.required && <span className="text-accent ml-1">*</span>}
        </p>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="opacity-0 group-hover:opacity-100 transition-opacity text-white/40 hover:text-rose-400"
        aria-label="Supprimer le champ"
      >
        <Trash2 className="size-4" />
      </button>
    </li>
  );
}
