import { Skeleton } from "@/components/ui/skeleton";

const CartAddressSkeleton = ({ rows = 2 }: { rows?: number }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="border border-[#E8E8E8] rounded-[10px] p-4">
        <div className="flex gap-3">
          <Skeleton className="w-6 h-6 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-full max-w-[320px]" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="w-10 h-10 rounded-full" />
        </div>
      </div>
    ))}
  </div>
);

export default CartAddressSkeleton;
