import { Skeleton } from "@/components/ui/skeleton";

const CheckoutProcessingSkeleton = () => (
  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
    <Skeleton className="h-12 w-12 rounded-full mb-4" />
    <Skeleton className="h-6 w-56 mb-2" />
    <Skeleton className="h-4 w-72 max-w-full" />
  </div>
);

export default CheckoutProcessingSkeleton;

