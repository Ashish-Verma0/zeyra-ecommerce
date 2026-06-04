import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const CARD_W = "w-[280px]";
const VISIBLE = 5;

type SkeletonState = "loading" | "error";

interface ProductCarouselSkeletonProps {
  state?: SkeletonState;
  message?: string;
}

/** Matches `ProductCarousel` + `ProductCard` footprint so layout does not jump on slow / failed network. */
const ProductCarouselSkeleton = ({ state = "loading", message }: ProductCarouselSkeletonProps) => {
  const sk = (className: string) => (
    <Skeleton className={cn(className, state === "error" && "animate-none")} />
  );

  return (
    <section className={cn("product-carousel-space", state === "error" && "opacity-[0.97]")}>
      <div className="section-container max-w-full pr-0">
        <div className="mb-8 flex items-center justify-between">
          <div className="max-w-[453px] flex-1">
            {sk("h-9 w-[min(100%,320px)] md:h-10 md:w-[min(100%,380px)] lg:h-11 lg:w-[min(100%,420px)]")}
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" size="icon" disabled className="h-10 w-10 rounded-full opacity-50" aria-hidden>
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <Button variant="outline" size="icon" disabled className="h-10 w-10 rounded-full opacity-50" aria-hidden>
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {state === "error" && message ? (
          <p className="mb-4 text-center text-[13px] text-muted-foreground" role="status">
            {message}
          </p>
        ) : null}

        <div className="scrollbar-hide flex gap-4 overflow-x-auto">
          {Array.from({ length: VISIBLE }).map((_, i) => (
            <div
              key={i}
              className={cn("flex-shrink-0 overflow-hidden rounded-2xl border border-border bg-white", CARD_W)}
            >
              {sk("min-h-[200px] w-full rounded-none rounded-t-2xl")}
              <div className="space-y-3 px-4 pb-5 pt-5">
                {sk("h-6 w-16 rounded-full")}
                {sk("h-4 w-full max-w-[220px]")}
                {sk("h-4 w-24")}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProductCarouselSkeleton;
