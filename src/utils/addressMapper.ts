import type { AddressFormData } from "@/components/AddNewAddress";
import type { AddressListItem, SaleorAddressNode } from "@/types/address";
import type { SaleorAddressInput } from "@/utils/checkoutShipping";
import {
  getCountryIsoFromName,
  getCountryNameFromIso,
  normalizeStateForCountry,
} from "@/utils/addressLocationData";
import { normalizePostalCode } from "@/utils/postalCode";
import { formatPhoneE164, parseE164Phone } from "@/utils/phoneUtils";

export function countryNameToCode(country: string): string {
  return getCountryIsoFromName(country) || country.slice(0, 2).toUpperCase();
}

export function countryCodeToName(code: string): string {
  return getCountryNameFromIso(code);
}

export function formDataToSaleorAddress(form: AddressFormData): SaleorAddressInput {
  const nameParts = form.name.trim().split(/\s+/);
  const firstName = nameParts[0] || "Guest";
  const lastName = nameParts.slice(1).join(" ") || "Customer";
  const country = countryNameToCode(form.country);

  return {
    firstName,
    lastName,
    streetAddress1: form.address1,
    streetAddress2: form.address2 || "",
    city: form.city,
    postalCode: normalizePostalCode(form.country, form.pincode),
    country,
    countryArea: form.state,
    phone: formatPhoneE164(form.countryCode, form.mobile, country),
  };
}

export function saleorAddressToFormData(addr: SaleorAddressNode): AddressFormData {
  const { countryCode, mobile } = parseE164Phone(addr.phone);

  return {
    name: `${addr.firstName} ${addr.lastName}`.trim(),
    countryCode,
    mobile,
    address1: addr.streetAddress1,
    address2: addr.streetAddress2 ?? "",
    country: countryCodeToName(addr.country.code),
    state: normalizeStateForCountry(
      countryCodeToName(addr.country.code),
      addr.countryArea ?? "",
    ),
    city: addr.city ?? "",
    pincode: addr.postalCode,
    addressType:
      addr.isDefaultShippingAddress ? "home" : "others",
    isDefault: Boolean(addr.isDefaultShippingAddress),
  };
}

export function saleorAddressToListItem(
  addr: SaleorAddressNode,
  index: number,
): AddressListItem {
  const formData = saleorAddressToFormData(addr);
  const tag =
    formData.addressType === "home"
      ? "Home"
      : formData.addressType === "office"
        ? "Office"
        : "Others";

  return {
    id: addr.id,
    label:
      addr.isDefaultShippingAddress || index === 0
        ? "DEFAULT ADDRESS"
        : index === 1
          ? "OTHER ADDRESSES"
          : "",
    name: formData.name,
    tag,
    address: [formData.address1, formData.address2, formData.city, formData.state, formData.pincode, formData.country]
      .filter(Boolean)
      .join(", "),
    mobile: `${formData.countryCode} ${formData.mobile}`,
    formData,
    isDefault: addr.isDefaultShippingAddress,
  };
}

export function guestFormToListItem(form: AddressFormData, id: string, index: number): AddressListItem {
  const tag =
    form.addressType === "home" ? "Home" : form.addressType === "office" ? "Office" : "Others";

  return {
    id,
    label: form.isDefault || index === 0 ? "DEFAULT ADDRESS" : index === 1 ? "OTHER ADDRESSES" : "",
    name: form.name,
    tag,
    address: [form.address1, form.address2, form.city, form.state, form.pincode, form.country]
      .filter(Boolean)
      .join(", "),
    mobile: `${form.countryCode} ${form.mobile}`,
    formData: form,
    isDefault: form.isDefault,
  };
}
