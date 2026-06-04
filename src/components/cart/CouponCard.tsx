import CouponCode from "@/assets/coupon-code-icon.svg";
import type { CouponOffer, VoucherApplyType } from "@/types/coupon";
import { cn } from "@/lib/utils";

interface CouponCardProps {
  coupon: CouponOffer;
  applicable?: boolean;
  applied?: boolean;
  /** Selected while logged out — will apply after sign-in. */
  pending?: boolean;
  isProcessing?: boolean;
  disabled?: boolean;
  onApply?: (code: string, type: VoucherApplyType) => void;
  onRemove?: () => void;
  className?: string;
}

const CouponCard = ({
  coupon,
  applicable = false,
  applied = false,
  pending = false,
  isProcessing = false,
  disabled = false,
  onApply,
  onRemove,
  className,
}: CouponCardProps) => (
  <div
    className={cn(
      "border rounded-[10px] p-3",
      applied ? "border-[#4B1668] bg-[#F9F7FB]" : "border-[#D8D8D8] bg-white",
      className,
    )}
  >
    <div className="flex items-center gap-3">
      <div className="w-[40px] h-[40px] rounded-full bg-[#4B1668] flex items-center justify-center shrink-0">
        <img src={CouponCode} alt="" className="w-5 h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[14px] font-bold text-[#3B1550] truncate">{coupon.code}</p>
        <p className="text-[13px] text-[#666]">{coupon.discountLabel}</p>
        {pending && (
          <span className="inline-block mt-1 text-[11px] font-semibold text-[#B45309]">
            Sign in to apply this coupon
          </span>
        )}
        {isProcessing && (
          <span className="inline-flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-[#4B1668]">
            <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-[#4B1668] border-t-transparent" />
            Updating…
          </span>
        )}
        {applicable && !applied && !pending && (
          <span className="inline-block mt-1 text-[11px] font-semibold text-[#1AAE76]">
            {coupon.type === "SHIPPING" ? "Shipping discount" : "Applicable on your cart"}
          </span>
        )}
      </div>
      {applied || pending ? (
        <button
          type="button"
          disabled={disabled}
          onClick={onRemove}
          className="px-3 py-1.5 border border-[#4B1668] rounded-[6px] text-[13px] font-semibold text-[#4B1668] disabled:opacity-50"
        >
          {pending ? "CLEAR" : "REMOVE"}
        </button>
      ) : (
        <button
          type="button"
          disabled={disabled || !applicable}
          onClick={() => onApply?.(coupon.code, coupon.type)}
          className="px-3 py-1.5 border border-black rounded-[6px] text-[13px] font-semibold disabled:opacity-50"
        >
          APPLY
        </button>
      )}
    </div>
    <p className="mt-2 text-[12px] text-[#777] leading-snug">{coupon.description}</p>
  </div>
);

export default CouponCard;
