import CouponCard from "@/components/cart/CouponCard";
import CouponListSkeleton from "@/components/cart/CouponListSkeleton";
import type { CouponOffer, VoucherApplyType } from "@/types/coupon";

interface CartCouponsPanelProps {
  couponsLoading: boolean;
  couponsError: string | null;
  featuredCoupon: CouponOffer | null;
  appliedCoupon: CouponOffer | null;
  appliedVoucherCode?: string | null;
  isCouponBusy?: boolean;
  itemsCount: number;
  promoInput: string;
  onPromoInputChange: (value: string) => void;
  onApply: (code?: string, type?: VoucherApplyType) => void;
  onRemove: () => void;
  onOpenAll: () => void;
  isCouponAppliedOnCard: (code: string) => boolean;
  isCouponPendingOnCard: (code: string) => boolean;
}

const CartCouponsPanel = ({
  couponsLoading,
  couponsError,
  featuredCoupon,
  appliedCoupon,
  appliedVoucherCode,
  isCouponBusy = false,
  itemsCount,
  promoInput,
  onPromoInputChange,
  onApply,
  onRemove,
  onOpenAll,
  isCouponAppliedOnCard,
  isCouponPendingOnCard,
}: CartCouponsPanelProps) => {
  const displayCoupon = appliedCoupon ?? featuredCoupon;

  return (
    <>
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-[20px] font-bold leading-none">Coupons</h2>
        <button
          type="button"
          onClick={onOpenAll}
          className="text-[14px] underline text-[#6B6B6B]"
        >
          All Coupons
        </button>
      </div>
      <p className="text-[12px] text-[#666] mb-3 leading-relaxed">
        Only the codes shown here apply when you click <strong>Apply</strong> (for example,
        FREESHIPPING).
      </p>

      {isCouponBusy && appliedVoucherCode && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#E8E4EE] bg-[#FAF8FC] px-3 py-2 text-[12px] text-[#4B1668]">
          <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#4B1668] border-t-transparent" />
          <span>Syncing coupon...</span>
        </div>
      )}

      {couponsLoading ? (
        <div className="mb-7">
          <CouponListSkeleton rows={1} />
        </div>
      ) : displayCoupon ? (
        <div className="mb-7">
          <CouponCard
            coupon={displayCoupon}
            applicable={!appliedVoucherCode || isCouponAppliedOnCard(displayCoupon.code)}
            applied={!!appliedVoucherCode && isCouponAppliedOnCard(displayCoupon.code)}
            pending={isCouponPendingOnCard(displayCoupon.code)}
            isProcessing={isCouponBusy && !!appliedVoucherCode && isCouponAppliedOnCard(displayCoupon.code)}
            disabled={isCouponBusy || itemsCount === 0}
            onApply={(code, type) => onApply(code, type)}
            onRemove={onRemove}
          />
        </div>
      ) : (
        <div className="border border-dashed border-[#D7D7D7] rounded-[8px] px-3 py-4 mb-7 text-center text-[13px] text-[#666]">
          {couponsError
            ? "Could not load coupons. Enter a code below to apply manually."
            : "No coupons are applicable to your cart right now."}
        </div>
      )}

      {!appliedVoucherCode && (
        <div className="flex gap-2 mb-7">
          <input
            type="text"
            value={promoInput}
            onChange={(e) => onPromoInputChange(e.target.value.toUpperCase())}
            placeholder="Coupon code"
            className="flex-1 border border-[#D7D7D7] rounded-[6px] px-3 py-2 text-[14px] bg-white"
          />
          <button
            type="button"
            disabled={isCouponBusy || itemsCount === 0}
            onClick={() => onApply()}
            className="px-4 py-2 bg-[#4B1668] text-white rounded-[6px] text-[14px] font-bold disabled:opacity-50"
          >
            {isCouponBusy ? "Updating..." : "Apply"}
          </button>
        </div>
      )}
    </>
  );
};

export default CartCouponsPanel;
