import { Skeleton } from "@/components/ui/skeleton";

export function FormCardSkeleton() {
  return (
    <div className="rounded-xl bg-white p-5 border border-border shadow-md">
      <div className="flex justify-between items-start mb-4 gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <Skeleton className="h-6 w-20 rounded" />
      </div>
      <div className="grid grid-cols-3 gap-4 border-t border-border pt-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-6 w-8" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-6 w-10" />
        </div>
        <div className="flex items-center justify-end">
          <Skeleton className="size-8 rounded-full" />
        </div>
      </div>
    </div>
  );
}
