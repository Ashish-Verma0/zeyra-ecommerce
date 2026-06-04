import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import CouponCard from "@/components/cart/CouponCard";
import CouponListSkeleton from "@/components/cart/CouponListSkeleton";
import type { CouponOffer, VoucherApplyType } from "@/types/coupon";

interface CouponsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  promoInput: string;
  onPromoInputChange: (value: string) => void;
  onApply: (code?: string, voucherType?: VoucherApplyType) => void;
  onRemove: () => void;
  couponsLoading: boolean;
  couponsError: string | null;
  applicableCoupons: CouponOffer[];
  appliedCoupon: CouponOffer | null;
  appliedVoucherCode?: string | null;
  isCouponBusy?: boolean;
  itemsCount: number;
  isCouponAppliedOnCard: (code: string) => boolean;
  isCouponPendingOnCard: (code: string) => boolean;
}

function CouponsDialog({
  open,
  onOpenChange,
  promoInput,
  onPromoInputChange,
  onApply,
  onRemove,
  couponsLoading,
  couponsError,
  applicableCoupons,
  appliedCoupon,
  appliedVoucherCode,
  isCouponBusy = false,
  itemsCount,
  isCouponAppliedOnCard,
  isCouponPendingOnCard,
}: CouponsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="text-[20px] font-bold">Coupons</DialogTitle>
        </DialogHeader>

        <div className="flex gap-2 mt-3">
          <input
            type="text"
            value={promoInput}
            onChange={(e) => onPromoInputChange(e.target.value.toUpperCase())}
            placeholder="Enter coupon code"
            className="flex-1 border border-[#ccc] rounded-[8px] px-3 py-2 text-[14px]"
          />
          <button
            type="button"
            disabled={isCouponBusy || itemsCount === 0}
            onClick={() => onApply()}
            className="px-4 py-2 bg-[#4B1668] text-white rounded-[8px] text-[14px] font-bold disabled:opacity-50"
          >
            {isCouponBusy ? "Updating..." : "Apply"}
          </button>
        </div>

        {isCouponBusy && appliedVoucherCode && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E8E4EE] bg-[#FAF8FC] px-3 py-2 text-[12px] text-[#4B1668]">
            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#4B1668] border-t-transparent" />
            <span>Syncing coupon for your selected address...</span>
          </div>
        )}

        <div className="mt-5 space-y-4 max-h-[360px] overflow-y-auto pr-1">
          {couponsLoading ? (
            <CouponListSkeleton rows={3} />
          ) : (
            <>
              {appliedCoupon && (
                <CouponCard
                  coupon={appliedCoupon}
                  applicable
                  applied={!!appliedVoucherCode && isCouponAppliedOnCard(appliedCoupon.code)}
                  pending={isCouponPendingOnCard(appliedCoupon.code)}
                  isProcessing={
                    isCouponBusy &&
                    !!appliedVoucherCode &&
                    isCouponAppliedOnCard(appliedCoupon.code)
                  }
                  disabled={isCouponBusy}
                  onRemove={onRemove}
                />
              )}

              {applicableCoupons.length > 0 ? (
                <div>
                  <p className="text-[13px] font-bold text-[#3B1550] mb-2">
                    Applicable on your cart ({applicableCoupons.length})
                  </p>
                  <div className="space-y-3">
                    {applicableCoupons.map((coupon) => (
                      <CouponCard
                        key={coupon.code}
                        coupon={coupon}
                        applicable
                        applied={isCouponAppliedOnCard(coupon.code) && !!appliedVoucherCode}
                        pending={isCouponPendingOnCard(coupon.code)}
                        isProcessing={
                          isCouponBusy &&
                          !!appliedVoucherCode &&
                          isCouponAppliedOnCard(coupon.code)
                        }
                        disabled={isCouponBusy || itemsCount === 0}
                        onApply={(code, type) => onApply(code, type)}
                        onRemove={onRemove}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                !couponsError && (
                  <p className="text-[13px] text-[#666]">
                    No coupons apply to your cart right now. You can still enter a code above.
                  </p>
                )
              )}

              {couponsError && (
                <p className="text-[13px] text-[#D44]">
                  {couponsError}. Enter a code manually above to try again.
                </p>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default CouponsDialog;
