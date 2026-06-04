import type { AddressFormData } from "@/components/AddNewAddress";

export interface AddressListItem {
  id: string;
  label: string;
  name: string;
  tag: string;
  address: string;
  mobile: string;
  formData: AddressFormData;
  isDefault?: boolean;
}

export interface SaleorAddressNode {
  id: string;
  firstName: string;
  lastName: string;
  streetAddress1: string;
  streetAddress2?: string | null;
  city: string;
  postalCode: string;
  countryArea: string;
  phone?: string | null;
  isDefaultShippingAddress?: boolean;
  isDefaultBillingAddress?: boolean;
  country: { code: string; country?: string };
}
