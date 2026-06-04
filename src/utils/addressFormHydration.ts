import type { AddressFormData } from "@/components/AddNewAddress";
import type { AddressListItem } from "@/types/address";

/** Stable key for edit form remount — avoids reset on object reference changes. */
export function buildAddressFormHydrationKey(data?: Partial<AddressFormData> | null): string {
  if (!data) return "new";
  return [
    data.name ?? "",
    data.mobile ?? "",
    data.address1 ?? "",
    data.country ?? "",
    data.state ?? "",
    data.city ?? "",
    data.pincode ?? "",
    data.addressType ?? "",
    data.isDefault ?? false,
  ].join("|");
}

export function snapshotAddressFormData(formData: AddressFormData): AddressFormData {
  return { ...formData };
}

/** Address content fingerprint for shipping/coupon sync (ID alone is not enough). */
export function buildAddressSyncKey(
  address?: Partial<AddressFormData> | AddressListItem | null,
): string {
  if (!address) return "none";
  const fd =
    "formData" in address && address.formData
      ? address.formData
      : (address as Partial<AddressFormData>);
  return [
    fd.country ?? "",
    fd.state ?? "",
    fd.city ?? "",
    fd.pincode ?? "",
    fd.address1 ?? "",
    fd.address2 ?? "",
  ].join("|");
}
