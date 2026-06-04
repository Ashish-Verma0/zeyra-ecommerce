import type { PersonalDetails } from "@/components/registration/types";
import { formatPhoneE164 } from "@/utils/phoneUtils";
import { validatePostalCode } from "@/utils/postalCode";

export type PersonalDetailsFieldErrors = Partial<Record<keyof PersonalDetails, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Per-field validation. Proceed to step 2+ only when all fields are clear. */
export function getPersonalDetailsFieldErrors(d: PersonalDetails): PersonalDetailsFieldErrors {
  const e: PersonalDetailsFieldErrors = {};

  const fn = d.firstName.trim();
  if (!fn) e.firstName = "First name is required.";
  else if (fn.length < 2) e.firstName = "Use at least 2 characters.";

  const ln = d.lastName.trim();
  if (!ln) e.lastName = "Last name is required.";
  else if (ln.length < 2) e.lastName = "Use at least 2 characters.";

  const email = d.email.trim();
  if (!email) e.email = "Email is required.";
  else if (!EMAIL_RE.test(email)) e.email = "Enter a valid email address.";

  if (!d.dialCode.trim()) {
    e.mobile = "Select country code.";
  } else if (!d.mobile.trim()) {
    e.mobile = "Mobile number is required.";
  } else {
    try {
      formatPhoneE164(d.dialCode, d.mobile, d.country);
    } catch (error) {
      e.mobile = error instanceof Error ? error.message : "Enter a valid mobile number.";
    }
  }

  if (!d.addressLine1.trim()) e.addressLine1 = "Address line 1 is required.";

  const a2 = d.addressLine2.trim();
  if (a2.length > 0 && a2.length < 2) {
    e.addressLine2 = "If filled, use at least 2 characters.";
  }

  if (!d.country.trim()) e.country = "Please select a country.";
  if (!d.state.trim()) e.state = "State / province is required.";
  if (!d.city.trim()) e.city = "City is required.";

  const pinResult = validatePostalCode(d.country, d.pin);
  if (pinResult !== true) {
    e.pin = pinResult;
  }

  return e;
}

export function hasPersonalDetailsFieldErrors(errors: PersonalDetailsFieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function buildSignupMetadata(d: PersonalDetails): { key: string; value: string }[] {
  const rows: { key: string; value: string }[] = [
    { key: "phone", value: `${d.dialCode} ${d.mobile}`.trim() },
    { key: "address_line1", value: d.addressLine1.trim() },
    { key: "address_line2", value: d.addressLine2.trim() },
    { key: "country", value: d.country.trim() },
    { key: "state", value: d.state.trim() },
    { key: "city", value: d.city.trim() },
    { key: "postal_code", value: d.pin.trim() },
  ];
  return rows.filter((r) => r.value.length > 0);
}
