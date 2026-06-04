import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type SkeletonState = "loading" | "error";

export interface ProductGridSkeletonProps {
  viewMode: "grid" | "list";
  /** Match `itemsPerPage` so height stays close to loaded grid. */
  count?: number;
  state?: SkeletonState;
  message?: string;
}

function GridCardSkeleton({ state }: { state: SkeletonState }) {
  const sk = (className: string) => (
    <Skeleton className={cn(className, state === "error" && "animate-none")} />
  );

  return (
    <div className="mx-auto w-full max-w-full overflow-hidden rounded-2xl border border-border bg-white shadow-[0px_1px_3px_0px_rgba(0,0,0,0.15)] sm:mx-0 sm:max-w-[335px]">
      {sk("h-[220px] w-full rounded-none sm:h-[335px]")}
      <div className="flex min-h-[155px] flex-col justify-between gap-3 border-t border-[#E7E7E7] p-4 sm:p-6">
        <div className="space-y-2">
          {sk("h-6 w-16 rounded-[8px]")}
          {sk("h-4 w-full")}
          {sk("h-4 w-[85%]")}
        </div>
        {sk("h-8 w-28")}
      </div>
    </div>
  );
}

function ListRowSkeleton({ state }: { state: SkeletonState }) {
  const sk = (className: string) => (
    <Skeleton className={cn(className, state === "error" && "animate-none")} />
  );

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 sm:flex-row">
      {sk("h-48 w-full rounded-xl sm:h-32 sm:w-32")}
      <div className="flex flex-1 flex-col justify-center gap-3 py-1">
        {sk("h-5 w-20 rounded-md")}
        {sk("h-4 w-full max-w-md")}
        {sk("h-4 w-[66%] max-w-sm")}
        {sk("h-7 w-32")}
      </div>
    </div>
  );
}

const ProductGridSkeleton = ({
  viewMode,
  count = 8,
  state = "loading",
  message,
}: ProductGridSkeletonProps) => {
  const n = Math.min(Math.max(count, 1), 24);
  const rows = Array.from({ length: n });

  return (
    <div className="w-full" aria-busy={state === "loading"} aria-live="polite">
      {state === "error" && message ? (
        <p className="mb-6 text-center text-[13px] text-red-600" role="alert">
          {message}
        </p>
      ) : null}

      {viewMode === "list" ? (
        <div className="flex flex-col gap-4">
          {rows.map((_, i) => (
            <ListRowSkeleton key={i} state={state} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-3.5 lg:grid-cols-4">
          {rows.map((_, i) => (
            <GridCardSkeleton key={i} state={state} />
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductGridSkeleton;
