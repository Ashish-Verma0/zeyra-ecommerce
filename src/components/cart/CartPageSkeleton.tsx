import { Skeleton } from "@/components/ui/skeleton";

const CartPageSkeleton = () => {
  return (
    <div className="space-y-4 sm:space-y-6">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="border border-[#E8E8E8] rounded-[10px] px-3 py-3 sm:px-4 sm:py-[14px]"
        >
          <div className="flex flex-col sm:flex-row gap-4">
            <Skeleton className="w-[120px] h-[120px] shrink-0 mx-auto sm:mx-0" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-5 w-3/4 max-w-[280px]" />
              <Skeleton className="h-4 w-40" />
              <div className="flex gap-3">
                <Skeleton className="h-4 w-16" />
                <Skeleton className="h-4 w-24" />
              </div>
            </div>
            <div className="flex flex-col items-end gap-3">
              <Skeleton className="h-8 w-28" />
              <Skeleton className="h-9 w-32" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default CartPageSkeleton;
