import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

interface FormCardProps {
  form: {
    id: string;
    title: string;
    status: "draft" | "published";
    response_count?: number;
    updated_at: string;
  };
}

function formatDate(s: string) {
  const d = new Date(s);
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function FormCard({ form }: FormCardProps) {
  const published = form.status === "published";
  return (
    <Link
      to="/forms/$id/edit"
      params={{ id: form.id }}
      className="group block rounded-xl bg-white p-5 border border-border shadow-md hover:border-accent/30 transition-all"
    >
      <div className="flex justify-between items-start mb-4 gap-3">
        <div className="min-w-0">
          <h3 className="font-display font-semibold truncate group-hover:text-accent transition-colors">
            {form.title || "Sans titre"}
          </h3>
          <p className="text-xs text-foreground/40 mt-0.5">
            Modifié le {formatDate(form.updated_at)}
          </p>
        </div>
        {published ? (
          <span className="shrink-0 px-2 py-1 bg-accent/5 text-accent text-[10px] font-bold rounded ring-1 ring-accent/10 flex items-center gap-1.5 font-mono">
            <span className="size-1.5 bg-accent rounded-full animate-pulse" /> PUBLIÉ
          </span>
        ) : (
          <span className="shrink-0 px-2 py-1 bg-muted text-foreground/40 text-[10px] font-bold rounded ring-1 ring-border font-mono">
            BROUILLON
          </span>
        )}
      </div>
      <div className="grid grid-cols-3 gap-4 border-t border-border pt-4">
        <div>
          <p className="text-[10px] uppercase text-foreground/30 font-mono">Réponses</p>
          <p className="font-display text-lg font-bold">{form.response_count ?? 0}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-foreground/30 font-mono">Statut</p>
          <p className="font-display text-lg font-bold">{published ? "Live" : "—"}</p>
        </div>
        <div className="text-right flex items-center justify-end">
          <div className="size-8 bg-muted rounded-full flex items-center justify-center text-foreground/40 group-hover:bg-accent group-hover:text-accent-foreground transition-colors">
            <ArrowRight className="size-4" />
          </div>
        </div>
      </div>
    </Link>
  );
}
