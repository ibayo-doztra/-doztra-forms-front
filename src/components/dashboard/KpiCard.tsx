import { Skeleton } from "@/components/ui/skeleton";

type Tone = "up" | "down" | "neutral" | "accent";

export function KpiCard({
  label,
  value,
  trend,
  trendTone = "neutral",
  loading = false,
}: {
  label: string;
  value: string;
  trend?: string;
  trendTone?: Tone;
  loading?: boolean;
}) {
  const trendClasses: Record<Tone, string> = {
    up: "text-emerald-600",
    down: "text-rose-500",
    neutral: "text-foreground/30",
    accent: "text-accent",
  };
  return (
    <div className="rounded-xl bg-white p-6 border border-border shadow-md">
      <p className="text-[10px] uppercase tracking-widest text-foreground/50 font-mono mb-2">
        {label}
      </p>
      <div className="flex items-baseline gap-2">
        {loading ? (
          <Skeleton className="h-9 w-24" />
        ) : (
          <h3 className="font-display text-4xl font-bold tracking-tighter">{value}</h3>
        )}
        {loading ? (
          <Skeleton className="h-3 w-12" />
        ) : trend ? (
          <span className={`text-[10px] font-bold font-mono ${trendClasses[trendTone]}`}>
            {trend}
          </span>
        ) : null}
      </div>
      <div className="mt-4 flex gap-1 items-end h-8">
        {loading ? (
          <>
            <Skeleton className="w-full h-4 rounded-sm" />
            <Skeleton className="w-full h-6 rounded-sm" />
            <Skeleton className="w-full h-8 rounded-sm" />
            <Skeleton className="w-full h-5 rounded-sm" />
          </>
        ) : (
          <>
            <div className="w-full bg-muted h-4 rounded-sm" />
            <div className="w-full bg-muted h-6 rounded-sm" />
            <div className="w-full bg-accent h-8 rounded-sm" />
            <div className="w-full bg-muted h-5 rounded-sm" />
          </>
        )}
      </div>
    </div>
  );
}
