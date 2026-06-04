import { Tag } from "lucide-react";

type CartActiveStoreOfferProps = {
  promotionName: string;
  promotionDiscount: number;
  formatPrice: (amount: number) => string;
};

/**
 * Saleor Order Promotion — auto-applied by server when cart rules match.
 * Not a voucher; cannot be applied/removed from the Coupons panel.
 */
const CartActiveStoreOffer = ({
  promotionName,
  promotionDiscount,
  formatPrice,
}: CartActiveStoreOfferProps) => {
  return (
    <div className="mb-6 rounded-[10px] border border-[#E0D4EB] bg-[#FAF7FC] px-4 py-3">
      <div className="flex items-start gap-2">
        <Tag className="w-4 h-4 text-[#4B1668] mt-0.5 shrink-0" />
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-[#4B1668] leading-snug">
            Auto store offer: {promotionName}
          </p>
          <p className="mt-1 text-[12px] text-[#5D5D5D] leading-relaxed">
            This is <strong>not</strong> a coupon code from the list below. Saleor applied this
            discount automatically when your cart matched store rules (for example, 3 items). You
            cannot Apply or Remove it here — only disable or edit it in Saleor Dashboard →{" "}
            <strong>Discounts → Promotions</strong>.
          </p>
          {promotionDiscount > 0 && (
            <p className="mt-2 text-[13px] font-medium text-[#3B1550]">
              Estimated savings on lines: {formatPrice(promotionDiscount)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default CartActiveStoreOffer;
