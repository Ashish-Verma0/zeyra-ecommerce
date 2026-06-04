import React, { useState } from "react";
import like from "@/assets/like.svg";
import dislike from "@/assets/dislike.svg";
import { ChevronDown, Package, Search } from "lucide-react";
import { cn } from "@/lib/utils";
type ReviewStatus = "published" | "pending";

interface Review {
  id: number;
  name: string;
  image: string;
  rating: number;
  date: string;
  text: string;
  status: ReviewStatus;
  likes: number;
  dislikes: number;
}

const initialReviews: Review[] = [
  {
    id: 1,
    name: "John Doe",
    image: "https://i.pravatar.cc/100?img=1",
    rating: 4.5,
    date: "2026-04-20",
    text: "Installing this smart lock was the best upgrade for my home. The fingerprint and app access work flawlessly, and I no longer worry about carrying keys. Super convenient and secure!",
    status: "published",
    likes: 2,
    dislikes: 0,
  },
  {
    id: 2,
    name: "Jane Smith",
    image: "https://i.pravatar.cc/100?img=2",
    rating: 4.0,
    date: "2026-04-18",
    text: "Installing this smart lock was the best upgrade for my home. The fingerprint and app access work flawlessly, and I no longer worry about carrying keys. Super convenient and secure!",
    status: "pending",
    likes: 1,
    dislikes: 1,
  },
  {
    id: 3,
    name: "Alex Johnson",
    image: "https://i.pravatar.cc/100?img=3",
    rating: 5,
    date: "2026-04-15",
    text: "Installing this smart lock was the best upgrade for my home. The fingerprint and app access work flawlessly, and I no longer worry about carrying keys. Super convenient and secure!",
    status: "published",
    likes: 5,
    dislikes: 0,
  },
];

const MyReviews: React.FC = () => {
  const [filter, setFilter] = useState<ReviewStatus>("published");
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [range, setRange] = useState("30");
  const [page, setPage] = useState(2);
  const [perPage, setPerPage] = useState("15");
  const totalRecords = 280;
  const totalPages = 19;
  const handleLike = (id: number) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === id ? { ...r, likes: r.likes + 1 } : r)),
    );
  };

  const handleDislike = (id: number) => {
    setReviews((prev) =>
      prev.map((r) => (r.id === id ? { ...r, dislikes: r.dislikes + 1 } : r)),
    );
  };

  const filteredReviews = reviews.filter((review) => review.status === filter);

  const publishedCount = reviews.filter((r) => r.status === "published").length;

  const pendingCount = reviews.filter((r) => r.status === "pending").length;

  return (
    <div>
     
     <div style={{ display: "flex", gap: "15px", marginBottom: "20px" }}>
  <button
    onClick={() => setFilter("published")}
    className={`px-6 py-4 rounded ${
      filter === "published"
        ? "bg-[#EBE8EE] text-[#624473]"
        : "bg-[#fff]"
    }`}
  >
    Published ({publishedCount})
  </button>

  <button
    onClick={() => setFilter("pending")}
    className={`px-4 py-2 rounded ${
      filter === "pending"
        ? "bg-[#EBE8EE] text-[#624473]"
        : "bg-[#fff]"
    }`}
  >
    Pending ({pendingCount})
  </button>
</div>

      
      {filteredReviews.map((review) => (
        <div
          key={review.id}
          style={{
            display: "flex",
            gap: "15px",
            padding: "15px",
            marginBottom: "15px",
            border: "1px solid #e0e0e0",
            borderRadius: "12px",
          }}
        >
          <img
            src={review.image}
            alt={review.name}
            style={{
              width: "120px",
              height: "102px",
              objectFit: "cover",
              borderRadius: "0px", // no rounded corners
            }}
          />

          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div className="bg-[#EBE8EE] p-1 rounded text-[16px] font-bold text-[#3B1550]">⭐ {review.rating}</div>
            
            </div>

            <div className="text-[16px] pt-4 pb-2">{review.text}</div>

        <div className="flex items-center gap-2 mt-2">
              <span className="text-[14px] font-bold">Was this helpful?</span>

              <button
                onClick={() => handleLike(review.id)}
                className="border rounded-lg w-[72px] h-[32px] hover:bg-gray-100 flex items-center justify-around"
              >
                <img src={like} alt="like" />
                <span>{review.likes}</span>
              </button>

              <button
                onClick={() => handleDislike(review.id)}
                className="border rounded-lg w-[72px] h-[32px] hover:bg-gray-100 flex items-center justify-around"
              >
                <img src={dislike} alt="dislike" />
                <span>{review.dislikes}</span>
              </button>
                <div className="w-[53%] text-right text-[14px]">{review.date}</div>
            </div>
          </div>
        </div>
      ))}
  <div className="mt-10 flex flex-col items-stretch justify-between gap-4 border-t border-[#f0f0f2] pt-6 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <select
              value={perPage}
              onChange={(e) => setPerPage(e.target.value)}
              className={cn(
                "h-[38px] w-[52px] cursor-pointer appearance-none rounded-[8px] border border-[#E5E7EB] bg-white py-0 pl-2 pr-7 font-['Helvetica',Arial,sans-serif] text-[12px] font-medium text-[#111]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b1550]/15",
              )}
            >
              <option value="10">10</option>
              <option value="15">15</option>
              <option value="20">20</option>
              <option value="50">50</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#414141]"
              strokeWidth={2}
            />
          </div>
          <p className="font-['Helvetica',Arial,sans-serif] text-[12px] font-normal text-[#707076]">
            Showing 1 To {perPage} Of {totalRecords} Records.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-end">
          <PaginationText label="First" onClick={() => setPage(1)} disabled={page <= 1} />
          <PaginationText label="Prev" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} />
          {[1, 2, 3, 4, 5].map((n) => (
            <PaginationButton key={n} label={String(n)} active={page === n} onClick={() => setPage(n)} />
          ))}
          <PaginationText
            label="Next"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
          />
          <PaginationText label="Last" onClick={() => setPage(totalPages)} disabled={page >= totalPages} />
        </div>
      </div>

    </div>
  );
  
};
const PaginationButton = ({
  label,
  active,
  onClick,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={cn(
      "flex h-9 min-w-[36px] items-center justify-center rounded-[8px] border font-['Helvetica',Arial,sans-serif] text-[12px] font-bold transition-colors",
      active
        ? "border-[#2D1347] bg-[#2D1347] text-white"
        : "border-[#E5E7EB] bg-white text-[#414141] hover:bg-[#f7f7f9]",
    )}
  >
    {label}
  </button>
);

const PaginationText = ({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={cn(
      "px-2 py-1.5 font-['Helvetica',Arial,sans-serif] text-[12px] font-medium text-[#414141] hover:underline disabled:cursor-not-allowed disabled:opacity-40 disabled:no-underline",
    )}
  >
    {label}
  </button>
);
export default MyReviews;
