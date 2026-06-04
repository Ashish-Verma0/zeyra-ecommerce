import { Skeleton } from "@/components/ui/skeleton";

const CartPaymentSkeleton = () => (
  <div className="space-y-4">
    <Skeleton className="h-6 w-48" />
    <Skeleton className="h-20 w-full rounded-lg" />
    <Skeleton className="h-4 w-24" />
    {Array.from({ length: 3 }).map((_, i) => (
      <Skeleton key={i} className="h-16 w-full rounded-lg" />
    ))}
  </div>
);

export default CartPaymentSkeleton;
