import React, { useMemo, useState } from "react";
import PlusIcon from "@/assets/add-address.svg";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ConfirmIcon from "@/assets/confirm-icon.svg";
import {
  usePaymentMethods,
  cardInputToSavedMethod,
  bankInputToSavedMethod,
  mergeCardUpdate,
  mergeBankUpdate,
} from "@/hooks/usePaymentMethods";
import { useToast } from "@/hooks/use-toast";
import { savedMethodToCardView } from "@/utils/paymentMethodDisplay";
import type { NewBankPaymentInput, NewCardPaymentInput, SavedPaymentMethod } from "@/types/payment";
import CartPageSkeleton from "@/components/cart/CartPageSkeleton";

const PaymentOptions: React.FC = () => {
  const { toast } = useToast();
  const {
    savedMethods,
    isLoading,
    isError,
    error,
    addMethod,
    updateMethod,
    deleteMethod,
    isSaving,
  } = usePaymentMethods();

  const cards = useMemo(
    () => savedMethods.map((m, i) => savedMethodToCardView(m, i)),
    [savedMethods],
  );

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"card" | "bank">("card");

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

  const openAdd = () => {
    setEditId(null);
    setCardForm({ cardNumber: "", cardHolder: "", expiry: "", cvv: "", isPrimary: false });
    setBankForm({
      type: "personal",
      firstName: "",
      lastName: "",
      accountNumber: "",
      routingNumber: "",
      isPrimary: false,
    });
    setActiveTab("card");
    setShowModal(true);
  };

  const openEdit = (id: string) => {
    const method = savedMethods.find((m) => m.id === id);
    if (!method) return;
    setEditId(id);
    if (method.type === "bank") {
      setActiveTab("bank");
      const parts = method.title.trim().split(/\s+/);
      setBankForm({
        type: method.bankName === "business" ? "business" : "personal",
        firstName: parts[0] ?? "",
        lastName: parts.slice(1).join(" "),
        accountNumber: method.cardLast4 ? `****${method.cardLast4}` : "",
        routingNumber: "",
        isPrimary: method.isPrimary,
      });
    } else {
      setActiveTab("card");
      setCardForm({
        cardNumber: method.cardLast4 ? `************${method.cardLast4}` : "",
        cardHolder: method.title,
        expiry: method.expiry || "",
        cvv: "",
        isPrimary: method.isPrimary,
      });
    }
    setShowModal(true);
    setActiveMenu(null);
  };

  const handleSave = async () => {
    try {
      if (editId) {
        const existing = savedMethods.find((m) => m.id === editId);
        if (!existing) {
          throw new Error("Payment method not found");
        }
        if (activeTab === "card") {
          await updateMethod(mergeCardUpdate(existing, cardForm));
        } else {
          await updateMethod(mergeBankUpdate(existing, bankForm));
        }
        toast({ title: "Updated", description: "Payment method saved." });
      } else if (activeTab === "card") {
        await addMethod(cardInputToSavedMethod(cardForm));
        toast({ title: "Card saved", description: "Payment method added." });
      } else {
        await addMethod(bankInputToSavedMethod(bankForm));
        toast({ title: "Bank account saved", description: "Payment method added." });
      }
      setShowModal(false);
      setEditId(null);
    } catch (err) {
      toast({
        title: "Could not save",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDelete = (id: string) => {
    setDeleteId(id);
    setActiveMenu(null);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteMethod(deleteId);
      toast({ title: "Removed", description: "Payment method deleted." });
    } catch (err) {
      toast({
        title: "Could not delete",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
    setDeleteId(null);
  };

  const handleDeactivate = async (id: string) => {
    const method = savedMethods.find((m) => m.id === id);
    if (!method) return;
    try {
      const updated: SavedPaymentMethod = { ...method, isActive: false, isPrimary: false };
      await updateMethod(updated);
      toast({ title: "Deactivated", description: "This payment method has been deactivated." });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
    setActiveMenu(null);
  };

  const handleActivate = async (id: string) => {
    const method = savedMethods.find((m) => m.id === id);
    if (!method) return;
    try {
      const updated: SavedPaymentMethod = { ...method, isActive: true };
      await updateMethod(updated);
      toast({ title: "Activated", description: "This payment method is active again." });
    } catch (err) {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
    setActiveMenu(null);
  };

  const toggleMenu = (id: string) => {
    setActiveMenu(activeMenu === id ? null : id);
  };

  if (isLoading) {
    return (
      <div className="p-4">
        <CartPageSkeleton />
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-4">
      {isError && (
        <p className="w-full text-[13px] text-red-600 mb-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2">
          {error instanceof Error ? error.message : "Could not load payment methods."}
        </p>
      )}

      <div
        onClick={openAdd}
        className="w-full sm:w-[48%] lg:w-[387px] h-[200px] cursor-pointer flex flex-col items-center justify-center border-2 border-[#E7E7E7] rounded-[16px] p-2 text-gray-500 shadow-sm hover:shadow-md transition"
      >
        <div className="w-full h-full bg-gray-100 rounded-xl p-4 flex flex-col items-center justify-center">
          <img src={PlusIcon} alt="add" className="w-10 h-10 mb-2" />
          <p className="text-[14px] font-bold text-[#3B1550]">+ Add New Card</p>
        </div>
      </div>

      {cards.map((card) => (
        <div
          key={card.id}
          className={`w-full sm:w-[48%] lg:w-[387px] h-[200px] rounded-xl p-4 relative text-white shadow-md hover:scale-[1.02] transition ${card.bg} ${
            !card.active ? "border-2 border-gray-400 opacity-80" : ""
          }`}
        >
          <div className="flex justify-between">
            <div>
              <p className="text-[13px] opacity-90">{card.bank}</p>
              <p className="text-[12px] opacity-80">
                {card.type} {card.type !== "Bank" ? "Card" : "Account"}
              </p>
              {card.type !== "Bank" && (
                <p className="tracking-widest py-6 text-[20px] font-bold">
                  **** **** **** {card.last4}
                </p>
              )}
              <div className="flex justify-between items-center">
                <p className={`font-semibold ${card.type === "Bank" ? "mt-6" : ""}`}>
                  <span className="text-[12px] block">Card Holder</span>
                  {card.cardHolder}
                </p>
                {card.type !== "Bank" && <p className="text-sm">Expiry: {card.expiry}</p>}
              </div>
              {card.isPrimary && (
                <span className="text-xs text-emerald-200">Primary</span>
              )}
              {!card.active && (
                <span className="text-xs text-red-200">Deactivated</span>
              )}
            </div>
            <div className="cursor-pointer text-xl" onClick={() => toggleMenu(card.id)}>
              ⋮
            </div>
          </div>

          {activeMenu === card.id && (
            <div className="absolute top-10 right-2 bg-white text-black border rounded-md shadow-md z-10 w-32">
              <div
                className="px-4 py-2 hover:bg-gray-100 cursor-pointer border-b"
                onClick={() => openEdit(card.id)}
              >
                Edit
              </div>
              <div
                className="px-4 py-2 hover:bg-gray-100 cursor-pointer border-b"
                onClick={() => handleDelete(card.id)}
              >
                Delete
              </div>
              {card.active ? (
                <div
                  className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                  onClick={() => void handleDeactivate(card.id)}
                >
                  Deactivate
                </div>
              ) : (
                <div
                  className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-emerald-700"
                  onClick={() => void handleActivate(card.id)}
                >
                  Activate
                </div>
              )}
            </div>
          )}
        </div>
      ))}

      <Dialog open={showModal} onOpenChange={setShowModal}>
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
        onConfirm={() => void confirmDelete()}
        title="Delete payment method?"
        description="This payment method will be removed from your account."
        confirmText="Yes, Remove"
        cancelText="Cancel"
        imagePath={ConfirmIcon}
      />
    </div>
  );
};

export default PaymentOptions;
