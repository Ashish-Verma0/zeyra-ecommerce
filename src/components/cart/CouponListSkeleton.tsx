import { Skeleton } from "@/components/ui/skeleton";

const CouponListSkeleton = ({ rows = 3 }: { rows?: number }) => (
  <div className="space-y-3">
    {Array.from({ length: rows }).map((_, index) => (
      <div key={index} className="border border-[#E5E5E5] rounded-[10px] p-3">
        <div className="flex items-center gap-3">
          <Skeleton className="w-10 h-10 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-8 w-16 rounded-[6px]" />
        </div>
        <Skeleton className="h-3 w-full mt-3" />
      </div>
    ))}
  </div>
);

export default CouponListSkeleton;
