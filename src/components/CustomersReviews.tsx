import { useMemo, useState } from "react";
import like from "../assets/like.svg";
import dislike from "../assets/dislike.svg";
import { useProductReviews, type ProductReview } from "@/hooks/useProductReviews";

type SortMode = "recent" | "highest" | "lowest";

type CustomersReviewsProps = {
  productId: string | null;
};

function avatarUrl(name: string): string {
  const seed = encodeURIComponent(name.trim() || "guest");
  return `https://api.dicebear.com/7.x/initials/svg?seed=${seed}`;
}

function formatReviewDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

function sortReviews(items: ProductReview[], mode: SortMode): ProductReview[] {
  const copy = [...items];
  if (mode === "highest") {
    return copy.sort((a, b) => b.rating - a.rating);
  }
  if (mode === "lowest") {
    return copy.sort((a, b) => a.rating - b.rating);
  }
  return copy.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

const CustomersReviews: React.FC<CustomersReviewsProps> = ({ productId }) => {
  const { summary, reviews, isLoading, isError } = useProductReviews(productId);
  const [sortMode, setSortMode] = useState<SortMode>("recent");

  const sortedReviews = useMemo(
    () => sortReviews(reviews, sortMode),
    [reviews, sortMode],
  );

  const averageRating = summary?.averageRating ?? 0;
  const reviewCount = summary?.reviewCount ?? reviews.length;
  const distribution = summary?.ratingDistribution ?? [];

  const distributionByStar = useMemo(() => {
    const map = new Map<number, number>();
    for (const row of distribution) {
      map.set(row.star, row.count);
    }
    return map;
  }, [distribution]);

  const maxDistributionCount = useMemo(() => {
    const counts = [5, 4, 3, 2, 1].map((star) => distributionByStar.get(star) ?? 0);
    return Math.max(1, ...counts);
  }, [distributionByStar]);

  if (!productId) return null;

  if (isLoading) {
    return (
      <section className="py-8">
        <p className="text-center text-muted-foreground">Loading reviews…</p>
      </section>
    );
  }

  if (isError) {
    return (
      <section className="py-8">
        <p className="text-center text-muted-foreground">
          Reviews are not available for this product right now.
        </p>
      </section>
    );
  }

  const hasReviews = reviewCount > 0 || sortedReviews.length > 0;

  return (
    <section>
      <h2 className="text-[30px] lg:text-[42px] font-bold text-foreground mb-4 text-center lg:text-left">
        Why Customers Choose Us
      </h2>
      <div className="w-[97%] mx-auto lg:py-10">
        <div className="flex flex-col md:flex-row justify-center items-center md:items-start gap-10">
          <div className="flex-1 text-center md:text-left">
            <h2 className="flex items-end gap-2 justify-center lg:justify-start text-[#3B1550]">
              <span className="text-[80px] font-bold leading-none">
                {hasReviews ? averageRating.toFixed(1) : "—"}
              </span>
              <span className="text-[20px] font-normal mb-2">/5</span>
            </h2>

            <div className="flex justify-center md:justify-start mt-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className="text-[#3B1550] flex items-center justify-center"
                  style={{ width: "30px", height: "28px", fontSize: "35px" }}
                >
                  {star <= Math.round(averageRating) ? "★" : "☆"}
                </span>
              ))}
            </div>

            <p className="mt-2 text-[16px] text-[#111111] font-normal">
              {hasReviews
                ? `Based on ${reviewCount} global rating${reviewCount === 1 ? "" : "s"}`
                : "No ratings yet"}
            </p>
          </div>

          <div className="flex-1 w-full max-w-md space-y-3 pr-4 pl-4 lg:pr-0px lg:pl-0px">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = distributionByStar.get(star) ?? 0;
              const widthPct = hasReviews
                ? `${Math.round((count / maxDistributionCount) * 100)}%`
                : "0%";
              return (
                <div key={star} className="flex items-center gap-3">
                  <span className="w-6">{star}★</span>
                  <div className="w-full bg-gray-200 rounded h-2">
                    <div
                      className="bg-[#3B1550] h-2 rounded"
                      style={{ width: widthPct }}
                    />
                  </div>
                  <span className="text-sm text-gray-600 w-8 text-right">{count}</span>
                </div>
              );
            })}
          </div>

          <div className="flex-1 flex flex-col items-center space-y-4">
            <button
              type="button"
              className="w-[228px] h-[40px] bg-[#3B1550] text-white border border-[#3B1550] rounded-[12px] hover:opacity-90"
            >
              + Write a Review
            </button>

            <select
              className="w-[226px] h-[56px] border border-[#3B1550] rounded-[12px] px-4"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
            >
              <option value="recent">Sort by: Most recent</option>
              <option value="highest">Sort by: Highest rating</option>
              <option value="lowest">Sort by: Lowest rating</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {!hasReviews && (
          <p className="text-center text-muted-foreground py-6">
            Be the first to review this product.
          </p>
        )}

        {sortedReviews.map((item) => (
          <div
            key={item.id}
            className="grid grid-cols-[30%_70%] gap-4 border border-[#E7E7E7] rounded-[16px] p-6"
          >
            <div className="flex flex-col lg:flex-row items-center gap-3">
              <img
                src={avatarUrl(item.authorName)}
                alt={item.authorName}
                className="w-[60px] h-[60px] rounded-full object-cover bg-[#EBE8EE]"
              />

              <div className="pl-0 lg:pl-4 text-center lg:text-left">
                <h4 className="text-[16px] text-[#111111] font-bold">{item.authorName}</h4>
                {item.city && (
                  <p className="text-[14px] text-[#414141] font-normal">{item.city}</p>
                )}
                <p className="text-[12px] text-[#888]">{formatReviewDate(item.createdAt)}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="text-yellow-500">
                <span className="flex items-center justify-center w-[57px] h-[27px] bg-[#EBE8EE] text-[#3B1550] rounded-[12px] text-[16px] font-bold">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-4 h-4 mr-2"
                    fill="#3B1550"
                    viewBox="0 0 24 24"
                    stroke="none"
                  >
                    <path d="M12 .587l3.668 7.568 8.332 1.151-6.064 5.805 1.432 8.28L12 18.896l-7.368 3.495 1.432-8.28-6.064-5.805 8.332-1.151z" />
                  </svg>
                  {item.rating}
                </span>
              </div>

              {item.title && (
                <p className="text-[16px] text-[#111111] font-semibold">{item.title}</p>
              )}

              <p className="text-[16px] text-[#414141] pt-[5px] leading-[25px]">{item.body}</p>

              <div className="flex items-center gap-2 mt-2">
                <span className="text-[14px] text-[#414141] font-bold">Was this helpful?</span>
                <button
                  type="button"
                  className="border border-[#E7E7E7] rounded-lg w-[72px] h-[32px] hover:bg-gray-100"
                  aria-label="Mark review helpful"
                >
                  <span className="flex items-center justify-around w-[72px] h-[32px] text-[14px] text-[#414141] font-bold rounded-[12px]">
                    <img src={like} alt="" />
                    0
                  </span>
                </button>
                <button
                  type="button"
                  className="border border-[#E7E7E7] rounded-lg w-[72px] h-[32px] hover:bg-gray-100"
                  aria-label="Mark review not helpful"
                >
                  <span className="flex text-[14px] text-[#414141] font-bold items-center justify-around w-[72px] h-[32px] rounded-[12px]">
                    <img src={dislike} alt="" /> 0
                  </span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default CustomersReviews;
