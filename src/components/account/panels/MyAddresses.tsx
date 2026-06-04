import React, { useState } from "react";
import PlusIcon from "@/assets/add-address.svg";
import RightNormal from "@/assets/right-normal.svg";
import ConfirmDialog from "../../../components/ui/ConfirmDialog";
import ConfirmIcon from "../../../assets/confirm-icon.svg";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import AddNewAddress, { type AddressFormData } from "@/components/AddNewAddress";
import { useAddresses } from "@/hooks/useAddresses";
import { useToast } from "@/hooks/use-toast";
import type { AddressListItem } from "@/types/address";
import {
  buildAddressFormHydrationKey,
  snapshotAddressFormData,
} from "@/utils/addressFormHydration";
import CartPageSkeleton from "@/components/cart/CartPageSkeleton";

const mapToDisplay = (addr: AddressListItem) => {
  const fd = addr.formData;
  return {
    id: addr.id,
    name: addr.name,
    type: addr.tag,
    line1: fd.address1,
    line2: fd.address2 ?? "",
    city: fd.city,
    state: fd.state,
    country: fd.country,
    pin: fd.pincode,
    mobile: fd.mobile,
    isDefault: Boolean(addr.isDefault),
    formData: fd,
  };
};

const MyAddresses: React.FC = () => {
  const { toast } = useToast();
  const {
    addresses,
    isLoading,
    isFetching,
    isError,
    error,
    createAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    isSaving,
  } = useAddresses();

  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editSnapshot, setEditSnapshot] = useState<AddressFormData | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const displayAddresses = addresses.map(mapToDisplay);
  const editData = editId ? displayAddresses.find((a) => a.id === editId) : null;

  const openAddDialog = () => {
    setEditId(null);
    setEditSnapshot(null);
    setOpen(true);
  };

  const openEditDialog = (addr: ReturnType<typeof mapToDisplay>) => {
    setEditSnapshot(snapshotAddressFormData(addr.formData));
    setEditId(addr.id);
    setOpen(true);
    setMenuOpenId(null);
  };

  const closeDialog = () => {
    setOpen(false);
    setEditId(null);
    setEditSnapshot(null);
  };

  const handleSaveAddress = async (data: AddressFormData) => {
    try {
      if (editId) {
        await updateAddress({ id: editId, form: data });
        toast({ title: "Address updated", description: "Your address has been saved." });
      } else {
        await createAddress(data);
        toast({
          title: "Address added",
          description: "New address saved and set as your default.",
        });
      }
      setOpen(false);
      setEditId(null);
      setEditSnapshot(null);
    } catch (err) {
      toast({
        title: "Could not save address",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSetDefault = async (id: string) => {
    setMenuOpenId(null);
    try {
      await setDefaultAddress(id);
      toast({ title: "Default updated", description: "This address is now your default." });
    } catch (err) {
      toast({
        title: "Could not update default",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleAddNew = () => {
    openAddDialog();
  };

  const handleEdit = (addr: ReturnType<typeof mapToDisplay>) => {
    openEditDialog(addr);
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteAddress(deleteId);
      toast({ title: "Address removed", description: "Address deleted from your account." });
    } catch (err) {
      toast({
        title: "Could not delete",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
    setDeleteId(null);
  };

  if (isLoading || (isFetching && addresses.length === 0)) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <CartPageSkeleton />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      {isError && (
        <p className="text-[13px] text-red-600 mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2">
          {error instanceof Error ? error.message : "Could not load addresses."}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div
          onClick={handleAddNew}
          className="w-full sm:w-[387px] h-[158px] cursor-pointer flex flex-col items-center justify-center border-2 border-[#E7E7E7] rounded-[16px] p-2 text-gray-500 shadow-sm hover:shadow-md transition"
        >
          <div className="w-full h-[150px] bg-gray-100 rounded-xl p-4 flex flex-col items-center justify-center">
            <div className="w-12 h-12 flex items-center justify-center mb-2">
              <img src={PlusIcon} alt="" />
            </div>
            <p className="text-[14px] font-bold text-[#3B1550]">Add New Address</p>
          </div>
        </div>

        {displayAddresses.map((addr) => (
          <div
            key={addr.id}
            className="relative bg-white border border-[#E7E7E7] rounded-2xl p-5 shadow transition hover:border-[#A593AF]"
          >
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-2">
                <img src={RightNormal} alt="" />
                <p className="font-semibold text-lg flex items-center gap-2 flex-wrap">
                  {addr.name}
                  <span className="text-xs px-2 py-1 rounded-full bg-[#EBE8EE] text-[#3B1550]">
                    {addr.type}
                  </span>
                  {addr.isDefault && (
                    <span className="text-xs px-2 py-1 rounded-full bg-[#3B1550] text-white font-bold">
                      DEFAULT
                    </span>
                  )}
                </p>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpenId(menuOpenId === addr.id ? null : addr.id)}
                  className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
                >
                  ⋮
                </button>

                {menuOpenId === addr.id && (
                  <div className="absolute right-0 mt-2 w-36 bg-white border rounded-lg shadow-md z-10">
                    <button
                      type="button"
                      onClick={() => handleEdit(addr)}
                      className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-100"
                    >
                      Edit
                    </button>
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => void handleSetDefault(addr.id)}
                        className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-100"
                      >
                        Set as default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteId(addr.id);
                        setMenuOpenId(null);
                      }}
                      className="block w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-gray-100"
                    >
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-3 text-sm text-gray-600">
              <p>
                {addr.line1}
                {addr.line2 ? `, ${addr.line2}` : ""}
              </p>
              <p>
                {addr.city}, {addr.state} - {addr.pin} {addr.country}
              </p>
              <p className="pt-4 text-[14px]">
                Mobile: <strong>{addr.mobile}</strong>
              </p>
            </div>
          </div>
        ))}
      </div>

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
            onSubmit={(data) => void handleSaveAddress(data)}
            onClose={closeDialog}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={() => void confirmDelete()}
        title="Delete this address?"
        description="This address will be removed from your account. You can add it again anytime."
        confirmText="Yes, Remove"
        cancelText="Cancel"
        imagePath={ConfirmIcon}
      />
    </div>
  );
};

export default MyAddresses;
