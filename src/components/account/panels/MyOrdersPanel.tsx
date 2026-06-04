import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Package, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useOrders } from "@/hooks/useOrders";
import CartPageSkeleton from "@/components/cart/CartPageSkeleton";
import type { OrderListView } from "@/types/order";

const linkClass =
  "border-0 bg-transparent p-0 font-['Helvetica',Arial,sans-serif] text-[12px] font-medium text-[#3B1550] underline underline-offset-2 decoration-[#3B1550] hover:text-[#2a0f3a]";

const MyOrdersPanel = () => {
  const { orders, isLoading, isError, error } = useOrders();
  const [query, setQuery] = useState("");
  const [range, setRange] = useState("365");
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState("10");

  const perPageNum = Number(perPage) || 10;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = orders;

    if (range !== "365") {
      const days = range === "30" ? 30 : 90;
      const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
      list = list.filter((o) => new Date(o.placedIso).getTime() >= cutoff);
    }

    if (!q) return list;
    return list.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.number.includes(q) ||
        o.lines.some((l) => l.name.toLowerCase().includes(q)),
    );
  }, [orders, query, range]);

  const totalRecords = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalRecords / perPageNum));
  const safePage = Math.min(page, totalPages);
  const pageStart = (safePage - 1) * perPageNum;
  const pageOrders = filtered.slice(pageStart, pageStart + perPageNum);

  if (isLoading) {
    return (
      <div className="w-full min-w-0 px-2 sm:px-0">
        <CartPageSkeleton />
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 max-w-none bg-white">
      {isError && (
        <p className="mb-4 rounded-lg border border-[#F5D0D0] bg-[#FFF5F5] px-3 py-2 text-[13px] text-[#D44]">
          {error instanceof Error ? error.message : "Could not load orders."}
        </p>
      )}

      <div className="flex flex-col overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white sm:flex-row sm:items-stretch">
        <div className="relative min-h-[44px] flex-1 border-b border-[#E5E7EB] sm:border-b-0 sm:border-r">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a9a9a]"
            strokeWidth={2}
          />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search all orders"
            className={cn(
              "h-[44px] rounded-none border-0 bg-transparent pl-10 pr-3 font-['Helvetica',Arial,sans-serif] text-[12px] text-[#111] shadow-none",
              "placeholder:text-[#9a9a9a]",
              "focus-visible:ring-0 focus-visible:ring-offset-0",
            )}
          />
        </div>
        <div className="relative min-w-0 shrink-0 sm:w-[240px] lg:w-[260px]">
          <select
            value={range}
            onChange={(e) => {
              setRange(e.target.value);
              setPage(1);
            }}
            className={cn(
              "h-[44px] w-full cursor-pointer appearance-none rounded-none border-0 bg-white py-0 pl-4 pr-10 font-['Helvetica',Arial,sans-serif] text-[12px] text-[#414141] shadow-none",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#3b1550]/15",
            )}
          >
            <option value="30">Orders in: Last 30 days</option>
            <option value="90">Orders in: Last 90 days</option>
            <option value="365">Orders in: Last 12 months</option>
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#414141]"
            strokeWidth={2}
          />
        </div>
      </div>

      {pageOrders.length === 0 ? (
        <div className="mt-6 rounded-[12px] border border-dashed border-[#D7D7D7] px-4 py-10 text-center">
          <p className="text-[14px] text-[#666]">No orders found.</p>
          <Link to="/" className="mt-3 inline-block text-[14px] font-semibold text-[#4B1668] underline">
            Continue shopping
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {pageOrders.map((order) => (
            <OrderCard key={order.saleorId} order={order} />
          ))}
        </div>
      )}

      {totalRecords > 0 && (
        <div className="mt-10 flex flex-col items-stretch justify-between gap-4 border-t border-[#f0f0f2] pt-6 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <select
                value={perPage}
                onChange={(e) => {
                  setPerPage(e.target.value);
                  setPage(1);
                }}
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
              Showing {pageStart + 1} to {Math.min(pageStart + perPageNum, totalRecords)} of{" "}
              {totalRecords} records.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-end">
            <PaginationText label="First" onClick={() => setPage(1)} disabled={safePage <= 1} />
            <PaginationText
              label="Prev"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
            />
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const n = i + 1;
              return (
                <PaginationButton
                  key={n}
                  label={String(n)}
                  active={safePage === n}
                  onClick={() => setPage(n)}
                />
              );
            })}
            <PaginationText
              label="Next"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
            />
            <PaginationText
              label="Last"
              onClick={() => setPage(totalPages)}
              disabled={safePage >= totalPages}
            />
          </div>
        </div>
      )}
    </div>
  );
};

const OrderCard = ({ order }: { order: OrderListView }) => (
  <article className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-sm">
    <div className="flex flex-col gap-4 border-b border-[#f0f0f2] p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex gap-3 min-w-0">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3EDF7] text-[#3B1550]">
          <Package className="h-5 w-5" strokeWidth={2} aria-hidden />
        </span>
        <div className="min-w-0">
          <Link
            to={`/orders/${encodeURIComponent(order.id)}`}
            className="font-['Helvetica',Arial,sans-serif] text-[14px] font-bold leading-tight text-[#111111] break-all hover:text-[#3B1550]"
          >
            Order ID: {order.id}
          </Link>
          <p className="mt-1 font-['Helvetica',Arial,sans-serif] text-[12px] font-normal text-[#707076]">
            Order Placed: {order.placed}
            {(order.status.kind === "processing" ||
              order.status.kind === "delivery" ||
              order.status.kind === "partial") && (
              <>
                {" "}
                <span className="text-[#707076]">|</span>{" "}
                <span className="font-medium text-[#a8559a]">
                  Est. Delivery: {order.status.est}
                </span>
              </>
            )}
          </p>
          {order.status.kind === "processing" ? (
            <p className="mt-1 font-['Helvetica',Arial,sans-serif] text-[12px] font-medium text-[#3B1550]">
              Processing
            </p>
          ) : null}
          {order.status.kind === "partial" ? (
            <p className="mt-1 font-['Helvetica',Arial,sans-serif] text-[12px] font-medium text-[#C77D0A]">
              Partially shipped — some items still on the way
            </p>
          ) : null}
          {order.status.kind === "delivery" ? (
            <p className="mt-1 font-['Helvetica',Arial,sans-serif] text-[12px] font-medium text-[#3B1550]">
              Confirmed
            </p>
          ) : null}
          {order.status.kind === "delivered" ? (
            <p className="mt-1 font-['Helvetica',Arial,sans-serif] text-[12px] font-medium text-[#1AAE76]">
              Delivered
            </p>
          ) : null}
          {order.status.kind === "cancelled" ? (
            <p className="mt-1 font-['Helvetica',Arial,sans-serif] text-[12px] font-medium text-[#D44]">
              Cancelled
            </p>
          ) : null}
        </div>
      </div>
      <div className="text-left lg:max-w-[280px] lg:text-right shrink-0">
        <p className="font-['Helvetica',Arial,sans-serif] text-[14px] font-bold text-[#111111]">
          Order Total: {order.total}
        </p>
        <Link to={`/orders/${encodeURIComponent(order.id)}`} className={linkClass}>
          View Details
        </Link>
      </div>
    </div>

    <div className="space-y-3 p-4 sm:p-5 sm:pt-4">
      {order.lines.map((line) => (
        <div
          key={line.id}
          className="flex flex-col gap-4 rounded-[10px] border border-[#E5E7EB] bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 gap-3">
            {line.image ? (
              <img
                src={line.image}
                alt={line.name}
                className="h-[72px] w-[72px] shrink-0 rounded-[8px] border border-[#E5E7EB] object-contain bg-white"
              />
            ) : (
              <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[8px] border border-[#E5E7EB] bg-gradient-to-br from-[#f3f4f6] to-[#e5e7eb]" />
            )}
            <div className="min-w-0">
              <p className="font-['Helvetica',Arial,sans-serif] text-[10px] font-bold uppercase tracking-[0.08em] text-[#3B1550] sm:text-[11px]">
                {line.category}
              </p>
              <p className="mt-1 font-['Helvetica',Arial,sans-serif] text-[14px] font-bold leading-snug text-[#111111]">
                {line.name}
              </p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-1 font-['Helvetica',Arial,sans-serif] text-[12px] font-normal text-[#707076]">
                <span>Model: {line.model}</span>
                <span className="text-[#d1d5db]">|</span>
                <span>Variant: {line.variant}</span>
                <span className="text-[#d1d5db]">|</span>
                <span>Qty: {line.quantity}</span>
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-row items-baseline justify-end gap-2 sm:flex-col sm:items-end">
            <span className="font-['Helvetica',Arial,sans-serif] text-[16px] font-bold text-[#3B1550]">
              {line.price}
            </span>
            {line.wasPrice !== line.price && (
              <span className="font-['Helvetica',Arial,sans-serif] text-[12px] font-normal text-[#9a9a9a] line-through">
                {line.wasPrice}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  </article>
);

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

export default MyOrdersPanel;
