import { useState } from "react";
import { CheckCircle2, Circle, MoreHorizontal } from "lucide-react";
import CartPaymentSkeleton from "@/components/cart/CartPaymentSkeleton";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ConfirmIcon from "@/assets/confirm-icon.svg";
import Edit from "@/assets/edit.svg";
import Delete from "@/assets/delete.svg";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type {
  NewBankPaymentInput,
  NewCardPaymentInput,
  PaymentGatewayOption,
} from "@/types/payment";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { isTestPaymentGateway } from "@/utils/checkoutPayment";

export type CartPaymentListItem = {
  id: string;
  sectionLabel: string;
  title: string;
  subtitle: string;
  tag?: string;
  isGateway?: boolean;
  methodType?: "card" | "bank";
  cardLast4?: string;
  bankName?: string;
  expiry?: string;
};

type CartPaymentSectionProps = {
  walletBalance: string;
  walletAmount: number;
  useWallet: boolean;
  onToggleWallet: (value: boolean) => void;
  methods: CartPaymentListItem[];
  gateways: PaymentGatewayOption[];
  selectedPaymentId: string;
  onSelectPayment: (id: string) => void;
  onAddCard?: (input: NewCardPaymentInput) => void | Promise<void>;
  onAddBank?: (input: NewBankPaymentInput) => void | Promise<void>;
  onUpdateCard?: (id: string, input: NewCardPaymentInput) => void | Promise<void>;
  onUpdateBank?: (id: string, input: NewBankPaymentInput) => void | Promise<void>;
  onDeleteMethod?: (id: string) => void | Promise<void>;
  isLoading?: boolean;
  isSaving?: boolean;
  errorMessage?: string | null;
  formatPrice: (amount: number) => string;
};

const CartPaymentSection = ({
  walletBalance,
  walletAmount,
  useWallet,
  onToggleWallet,
  methods,
  gateways,
  selectedPaymentId,
  onSelectPayment,
  onAddCard,
  onAddBank,
  onUpdateCard,
  onUpdateBank,
  onDeleteMethod,
  isLoading = false,
  isSaving = false,
  errorMessage = null,
  formatPrice,
}: CartPaymentSectionProps) => {
  const [splitPayment, setSplitPayment] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"card" | "bank">("card");
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [cardForm, setCardForm] = useState<NewCardPaymentInput>({
    cardNumber: "",
    cardHolder: "",
    expiry: "",
    cvv: "",
    isPrimary: false,
  });

  const [bankForm, setBankForm] = useState<NewBankPaymentInput>({
    type: "personal",
    firstName: "",
    lastName: "",
    accountNumber: "",
    routingNumber: "",
    isPrimary: false,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const isMaskedValue = (value: string) => value.includes("*");

  const validateCard = () => {
    const e: Record<string, string> = {};
    if (!editId || !isMaskedValue(cardForm.cardNumber)) {
      if (!cardForm.cardNumber) e.cardNumber = "Required";
    }
    if (!cardForm.cardHolder) e.cardHolder = "Required";
    if (!editId && !cardForm.expiry.trim()) e.expiry = "Required";
    if (editId && cardForm.expiry.trim() && !/^\d{2}\/\d{2}$/.test(cardForm.expiry.trim())) {
      e.expiry = "Use MM/YY format";
    }
    if (!editId && (!cardForm.cvv || cardForm.cvv.length < 3)) e.cvv = "Invalid CVV";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateBank = () => {
    const e: Record<string, string> = {};
    if (!bankForm.type) e.type = "Select type";
    if (!bankForm.firstName) e.firstName = "Required";
    if (!bankForm.lastName) e.lastName = "Required";
    if (!editId || !isMaskedValue(bankForm.accountNumber)) {
      if (!bankForm.accountNumber) e.accountNumber = "Required";
    }
    if (!editId && !bankForm.routingNumber) e.routingNumber = "Required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const resetForms = () => {
    setCardForm({ cardNumber: "", cardHolder: "", expiry: "", cvv: "", isPrimary: false });
    setBankForm({
      type: "personal",
      firstName: "",
      lastName: "",
      accountNumber: "",
      routingNumber: "",
      isPrimary: false,
    });
    setErrors({});
  };

  const openEdit = (item: CartPaymentListItem) => {
    if (!item.methodType) return;
    setEditId(item.id);

    if (item.methodType === "card") {
      setActiveTab("card");
      setCardForm({
        cardNumber: item.cardLast4 ? `************${item.cardLast4}` : "",
        cardHolder: item.title,
        expiry: item.expiry || "",
        cvv: "",
        isPrimary: item.tag === "Primary",
      });
    } else {
      setActiveTab("bank");
      const nameParts = item.title.trim().split(/\s+/);
      const accountLast4 =
        item.cardLast4 ?? item.subtitle.match(/(\d{4})\b/)?.[1] ?? "";
      setBankForm({
        type: item.bankName === "business" ? "business" : "personal",
        firstName: nameParts[0] ?? "",
        lastName: nameParts.slice(1).join(" "),
        accountNumber: accountLast4 ? `****${accountLast4}` : "",
        routingNumber: "",
        isPrimary: item.tag === "Primary",
      });
    }

    setShowModal(true);
  };

  const handleSave = async () => {
    const valid = activeTab === "card" ? validateCard() : validateBank();
    if (!valid) return;

    try {
      if (editId) {
        if (activeTab === "card") {
          await onUpdateCard?.(editId, cardForm);
        } else {
          await onUpdateBank?.(editId, bankForm);
        }
      } else if (activeTab === "card") {
        await onAddCard?.(cardForm);
      } else {
        await onAddBank?.(bankForm);
      }
      setShowModal(false);
      setEditId(null);
      resetForms();
    } catch {
      /* parent toast */
    }
  };

  const allMethods: CartPaymentListItem[] = [
    ...methods,
    ...gateways.map((g, i): CartPaymentListItem => ({
      id: `gateway-${g.id}`,
      sectionLabel:
        i === 0 ? (methods.length === 0 ? "PAYMENT GATEWAYS (SALEOR)" : "PAYMENT GATEWAYS (SALEOR)") : "",
      title: g.name,
      subtitle: [
        g.currencies.join(", ") || "Online payment",
        isTestPaymentGateway(g.id, g.name) ? "· Test — no real charge" : "",
      ]
        .filter(Boolean)
        .join(" "),
      isGateway: true,
    })),
  ];

  if (isLoading) {
    return <CartPaymentSkeleton />;
  }

  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
        <h2 className="text-lg sm:text-xl font-bold">Select Payment Option</h2>
        <button
          type="button"
          onClick={() => {
            setEditId(null);
            resetForms();
            setShowModal(true);
          }}
          className="underline text-sm text-[#6B6B6B] self-start sm:self-auto"
          disabled={isSaving}
        >
          Add Payment Option
        </button>
      </div>

      {errorMessage && (
        <p className="text-[13px] text-[#D44] mb-3 rounded-lg border border-[#F5D0D0] bg-[#FFF5F5] px-3 py-2">
          {errorMessage}
        </p>
      )}

      {methods.length > 0 && gateways.length === 0 && (
        <p className="text-[12px] text-[#B45309] mb-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2">
          No Saleor payment gateway on this channel. Enable payment in Saleor Dashboard → Channels →
          your channel → Payment methods.
        </p>
      )}

      <p className="text-xs font-bold mb-2">WALLET</p>
      <div className="border border-[#E8E8E8] rounded-[10px] p-3 sm:p-4 mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="font-bold text-[#3B1550]">Wallet: {walletBalance}</p>
          <p className="text-[11px] text-[#888] mt-1">
            Not connected to Saleor checkout yet (display only).
          </p>
        </div>
        <button
          type="button"
          disabled
          title="Wallet deduction is not wired to Saleor checkout"
          className="w-10 h-5 flex items-center rounded-full p-1 shrink-0 opacity-40 bg-gray-300 cursor-not-allowed"
        >
          <div className="bg-white w-4 h-4 rounded-full" />
        </button>
      </div>

      {methods.length > 0 && (
        <p className="text-xs font-bold mb-2 mt-2">SAVED IN YOUR ACCOUNT</p>
      )}

      {allMethods.length === 0 ? (
        <div className="border border-dashed border-[#D7D7D7] rounded-[10px] px-4 py-8 text-center text-[14px] text-[#666]">
          No payment methods configured. Add a card for your profile or enable a gateway in Saleor.
        </div>
      ) : (
        allMethods.map((m) => (
          <div key={m.id}>
            {m.sectionLabel && (
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-between sm:items-center mt-4 mb-2">
                <p className="text-xs font-bold">{m.sectionLabel}</p>
                {m.sectionLabel === "DEFAULT OPTION" && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm">Split Payment</span>
                    <button
                      type="button"
                      onClick={() => setSplitPayment(!splitPayment)}
                      className={`w-10 h-5 flex items-center rounded-full p-1 ${
                        splitPayment ? "bg-black" : "bg-gray-300"
                      }`}
                    >
                      <div
                        className={`bg-white w-4 h-4 rounded-full transition ${
                          splitPayment ? "translate-x-5" : ""
                        }`}
                      />
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="w-full border border-[#E8E8E8] rounded-[10px] mb-2 flex flex-col sm:flex-row items-stretch justify-between">
              <button
                type="button"
                onClick={() => onSelectPayment(m.id)}
                className="flex-1 p-3 sm:p-4 flex gap-2 text-left min-w-0"
              >
                {selectedPaymentId === m.id ? (
                  <CheckCircle2 className="fill-[#4B1668] text-white w-5 h-5 shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 shrink-0" />
                )}
                <div>
                  <p className="font-bold text-[14px]">{m.title}</p>
                  <p className="text-sm text-gray-500">{m.subtitle}</p>
                  {m.tag && (
                    <span className="text-[11px] text-[#4B1668] font-semibold">{m.tag}</span>
                  )}
                </div>
              </button>

              {!m.isGateway && (
                <div className="flex items-center pr-2 pb-2 sm:pb-0">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        className="w-10 h-10 rounded-full border border-[#E4E4E4] flex items-center justify-center shrink-0"
                        aria-label="Payment options menu"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-36 z-[200]">
                      <DropdownMenuItem
                        className="cursor-pointer"
                        onClick={() => openEdit(m)}
                      >
                        <span className="flex items-center gap-3 text-sm">
                          <img src={Edit} alt="" className="w-4 h-4" />
                          Edit
                        </span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="cursor-pointer text-red-600 focus:text-red-600"
                        onClick={() => setDeleteId(m.id)}
                      >
                        <span className="flex items-center gap-3 text-sm">
                          <img src={Delete} alt="" className="w-4 h-4" />
                          Delete
                        </span>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </div>
          </div>
        ))
      )}

      <Dialog
        open={showModal}
        onOpenChange={(open) => {
          setShowModal(open);
          if (!open) {
            setEditId(null);
            resetForms();
          }
        }}
      >
        <DialogContent className="w-[95vw] max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Edit Payment Option" : "Add Payment Option"}</DialogTitle>
          </DialogHeader>
          <div className="flex border-b mb-4">
            {(["card", "bank"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 capitalize ${
                  activeTab === tab ? "border-b-2 border-[#4B1668] font-semibold" : "text-gray-400"
                }`}
              >
                {tab === "card" ? "Pay Card" : "Bank Account"}
              </button>
            ))}
          </div>

          {activeTab === "card" ? (
            <div className="space-y-3">
              <input
                placeholder="Card Number"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={cardForm.cardNumber}
                onChange={(e) => setCardForm({ ...cardForm, cardNumber: e.target.value })}
              />
              {errors.cardNumber && <p className="text-xs text-red-500">{errors.cardNumber}</p>}
              <input
                placeholder="Card Holder"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={cardForm.cardHolder}
                onChange={(e) => setCardForm({ ...cardForm, cardHolder: e.target.value })}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="MM/YY"
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={cardForm.expiry}
                  onChange={(e) => setCardForm({ ...cardForm, expiry: e.target.value })}
                />
                <input
                  placeholder="CVV"
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={cardForm.cvv}
                  onChange={(e) => setCardForm({ ...cardForm, cvv: e.target.value })}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <select
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={bankForm.type}
                onChange={(e) =>
                  setBankForm({ ...bankForm, type: e.target.value as "personal" | "business" })
                }
              >
                <option value="personal">Personal</option>
                <option value="business">Business</option>
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  placeholder="First Name"
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={bankForm.firstName}
                  onChange={(e) => setBankForm({ ...bankForm, firstName: e.target.value })}
                />
                <input
                  placeholder="Last Name"
                  className="border rounded-lg px-3 py-2 text-sm"
                  value={bankForm.lastName}
                  onChange={(e) => setBankForm({ ...bankForm, lastName: e.target.value })}
                />
              </div>
              <input
                placeholder="Account Number"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={bankForm.accountNumber}
                onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
              />
              <input
                placeholder="Routing Number"
                className="w-full border rounded-lg px-3 py-2 text-sm"
                value={bankForm.routingNumber}
                onChange={(e) => setBankForm({ ...bankForm, routingNumber: e.target.value })}
              />
            </div>
          )}

          <div className="flex justify-end gap-3 mt-6">
            <button type="button" onClick={() => setShowModal(false)}>
              Cancel
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSave()}
              className="bg-[#4B1668] text-white px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) void onDeleteMethod?.(deleteId);
          setDeleteId(null);
        }}
        title="Delete payment method?"
        description="This payment method will be removed from your account."
        confirmText="Yes, Remove"
        cancelText="Cancel"
        imagePath={ConfirmIcon}
      />
    </>
  );
};

export default CartPaymentSection;

