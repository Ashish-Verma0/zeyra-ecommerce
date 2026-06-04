import { useState } from "react";
import { CheckCircle2, Circle, MoreHorizontal } from "lucide-react";
import Edit from "../assets/edit.svg";
import Delete from "../assets/delete.svg";
import ConfirmIcon from "../assets/confirm-icon.svg";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import CartAddressSkeleton from "@/components/cart/CartAddressSkeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import AddNewAddress, { type AddressFormData } from "./AddNewAddress";
import type { AddressListItem } from "@/types/address";
import {
  buildAddressFormHydrationKey,
  snapshotAddressFormData,
} from "@/utils/addressFormHydration";

import type { CheckoutShippingMethod } from "@/utils/checkoutMapper";

type CartAddressSectionProps = {
  addresses: AddressListItem[];
  selectedAddressId: string;
  onSelectAddress: (id: string) => void;
  onAddAddress?: (data: AddressFormData) => void | Promise<void>;
  onDeleteAddress?: (id: string) => void | Promise<void>;
  onUpdateAddress?: (id: string, data: AddressFormData) => void | Promise<void>;
  isLoading?: boolean;
  isFetching?: boolean;
  isSaving?: boolean;
  errorMessage?: string | null;
  shippingMethods?: CheckoutShippingMethod[];
  selectedDeliveryMethodId?: string | null;
  shippingAmount?: number;
  shippingCurrency?: string;
  shippingMethodName?: string | null;
  isShippingLoading?: boolean;
  shippingError?: string | null;
  onSelectShippingMethod?: (methodId: string) => void | Promise<void>;
  formatPrice?: (amount: number) => string;
};

const CartAddressSection = ({
  addresses,
  selectedAddressId,
  onSelectAddress,
  onAddAddress,
  onDeleteAddress,
  onUpdateAddress,
  isLoading = false,
  isFetching = false,
  isSaving = false,
  errorMessage = null,
  shippingMethods = [],
  selectedDeliveryMethodId = null,
  shippingAmount = 0,
  shippingCurrency = "USD",
  shippingMethodName = null,
  isShippingLoading = false,
  shippingError = null,
  onSelectShippingMethod,
  formatPrice,
}: CartAddressSectionProps) => {
  const formatAmount =
    formatPrice ??
    ((amount: number) =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: shippingCurrency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount));
  const [open, setOpen] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [editSnapshot, setEditSnapshot] = useState<AddressFormData | null>(null);

  const editData = editId ? addresses.find((a) => a.id === editId) : null;

  const openAddDialog = () => {
    setEditId(null);
    setEditSnapshot(null);
    setOpen(true);
  };

  const openEditDialog = (address: AddressListItem) => {
    setEditSnapshot(snapshotAddressFormData(address.formData));
    setEditId(address.id);
    setOpen(true);
    setMenuOpenId(null);
  };

  const closeDialog = () => {
    setOpen(false);
    setEditId(null);
    setEditSnapshot(null);
  };

  const saveAddress = async (data: AddressFormData) => {
    try {
      if (editId && onUpdateAddress) {
        await onUpdateAddress(editId, data);
      } else {
        await onAddAddress?.(data);
      }
      setOpen(false);
      setEditId(null);
      setEditSnapshot(null);
    } catch {
      /* parent shows toast */
    }
  };

  const confirmDelete = async () => {
    if (deleteId) {
      try {
        await onDeleteAddress?.(deleteId);
      } catch {
        /* parent shows toast */
      }
    }
    setDeleteId(null);
  };

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[24px] font-bold leading-none">Select Delivery Address</h2>
        <button
          type="button"
          onClick={openAddDialog}
          className="text-[14px] underline text-[#6B6B6B]"
          disabled={isLoading}
        >
          Add New Address
        </button>
      </div>

      {errorMessage && (
        <p className="text-[13px] text-[#D44] mb-3 rounded-lg border border-[#F5D0D0] bg-[#FFF5F5] px-3 py-2">
          {errorMessage}
        </p>
      )}

      {isLoading || (isFetching && addresses.length === 0) ? (
        <CartAddressSkeleton rows={2} />
      ) : addresses.length === 0 ? (
        <div className="border border-dashed border-[#D7D7D7] rounded-[10px] px-4 py-8 text-center text-[14px] text-[#666]">
          No saved addresses. Add a delivery address to continue.
        </div>
      ) : (
        <div className="space-y-3">
          {addresses.map((address, index) => (
            <div key={address.id}>
              {address.label && (
                <p
                  className={`text-[12px] font-bold text-[#000] ${
                    index > 0 ? "mt-4 mb-2" : "mb-2"
                  }`}
                >
                  {address.label}
                </p>
              )}

              <div className="w-full border border-[#E8E8E8] rounded-[10px] px-4 py-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex items-start justify-between">
                <button
                  type="button"
                  onClick={() => onSelectAddress(address.id)}
                  className="flex gap-3 text-left w-full"
                >
                  {selectedAddressId === address.id ? (
                    <CheckCircle2 className="w-[24px] h-[24px] mt-0.5 fill-[#4B1668] text-white" />
                  ) : (
                    <Circle className="w-[24px] h-[24px] mt-0.5" />
                  )}

                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-[16px] font-bold">{address.name}</p>
                      <span className="text-[14px] px-1.5 py-0.5 rounded-full bg-[#F0EBF5] text-[#4B1668]">
                        {address.tag}
                      </span>
                    </div>
                    <p className="text-[14px] text-[#666]">{address.address}</p>
                    <p className="text-[14px] text-[#666] mt-1">
                      Mobile: <strong>{address.mobile}</strong>
                    </p>
                  </div>
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpenId((prev) => (prev === address.id ? null : address.id))}
                    className="w-[48px] h-[48px] rounded-full border border-[#E4E4E4] flex items-center justify-center"
                  >
                    <MoreHorizontal className="w-5 h-5" />
                  </button>

                  {menuOpenId === address.id && (
                    <div className="absolute right-0 w-32 bg-white border rounded-md shadow-md z-20">
                      <button
                        type="button"
                        onClick={() => openEditDialog(address)}
                        className="w-full text-left px-3 py-2 hover:bg-gray-100 text-sm"
                      >
                        <span className="flex items-center">
                          <img className="mr-4" src={Edit} alt="" />
                          Edit
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteId(address.id);
                          setMenuOpenId(null);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-red-50 text-sm text-red-600"
                      >
                        <span className="flex items-center">
                          <img className="mr-4" src={Delete} alt="" />
                          Delete
                        </span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedAddressId && (
        <div className="mt-4 rounded-[10px] border border-[#E8E8E8] bg-[#FAFAFA] px-4 py-3">
          <p className="text-[14px] font-bold text-[#3B1550] mb-2">Shipping for selected address</p>

          {shippingError && (
            <p className="text-[12px] text-[#D44] mb-2">{shippingError}</p>
          )}

          {isShippingLoading ? (
            <p className="text-[13px] text-[#666]">Calculating shipping fee…</p>
          ) : shippingMethods.length > 1 ? (
            <div className="space-y-2">
              {shippingMethods.map((method) => {
                const methodPrice = method.price?.amount ?? shippingAmount;
                const isSelected = selectedDeliveryMethodId === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    disabled={isShippingLoading}
                    onClick={() => void onSelectShippingMethod?.(method.id)}
                    className={`w-full flex items-center justify-between rounded-[8px] border px-3 py-2 text-left text-[13px] transition ${
                      isSelected
                        ? "border-[#4B1668] bg-[#F9F7FB]"
                        : "border-[#DDDDDD] bg-white hover:border-[#4B1668]/40"
                    }`}
                  >
                    <span className="font-semibold text-[#111]">{method.name}</span>
                    <span className="font-bold text-[#3B1550]">{formatAmount(methodPrice)}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#666]">
                {shippingMethodName ? `Via ${shippingMethodName}` : "Standard delivery"}
              </span>
              <span className="font-bold text-[#3B1550]">
                {shippingAmount > 0 ? formatAmount(shippingAmount) : "Free"}
              </span>
            </div>
          )}
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={(val) => {
          if (val) setOpen(true);
          else closeDialog();
        }}
      >
        <DialogContent className="w-full max-w-[90%] sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle className="text-[24px] font-bold">
              {editData ? "Edit Address" : "Add New Address"}
            </DialogTitle>
          </DialogHeader>
          <AddNewAddress
            key={editSnapshot ? buildAddressFormHydrationKey(editSnapshot) : "new"}
            initialData={editSnapshot ?? undefined}
            isSubmitting={isSaving}
            onSubmit={(data) => void saveAddress(data)}
            onClose={closeDialog}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
        title={
          <>
            Are you sure you want to <br /> delete this record?
          </>
        }
        confirmText="Yes, Remove"
        cancelText="No"
        imagePath={ConfirmIcon}
        description="This action will permanently delete the selected address."
      />
    </>
  );
};

export default CartAddressSection;

