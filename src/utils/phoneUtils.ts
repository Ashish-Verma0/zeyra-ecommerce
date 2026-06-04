import {
  getExampleNumber,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import examples from "libphonenumber-js/mobile/examples";
import { getCountryIsoFromName } from "@/utils/addressLocationData";

/** Dial codes longest-first so +91 is not parsed as +9. */
const DIAL_CODES = ["+971", "+966", "+91", "+86", "+81", "+61", "+49", "+44", "+1"] as const;

export interface ParsedPhone {
  countryCode: string;
  mobile: string;
}

function resolveCountryIso(dialCode: string, countryIso?: string): CountryCode {
  if (countryIso && countryIso.length === 2) {
    return countryIso.toUpperCase() as CountryCode;
  }
  const dial = dialCode.trim();
  const dialMap: Record<string, CountryCode> = {
    "+91": "IN",
    "+1": "US",
    "+44": "GB",
    "+61": "AU",
    "+81": "JP",
    "+86": "CN",
    "+49": "DE",
    "+33": "FR",
    "+971": "AE",
    "+966": "SA",
  };
  return dialMap[dial] ?? "IN";
}

/** Parse Saleor / E.164 phone into dial code + national number for the form. */
export function parseE164Phone(phone: string | null | undefined): ParsedPhone {
  const cleaned = (phone ?? "").replace(/[\s()-]/g, "");
  if (!cleaned) {
    return { countryCode: "+91", mobile: "" };
  }

  const parsed = parsePhoneNumberFromString(cleaned);
  if (parsed?.countryCallingCode) {
    return {
      countryCode: `+${parsed.countryCallingCode}`,
      mobile: parsed.nationalNumber,
    };
  }

  if (!cleaned.startsWith("+")) {
    const digits = cleaned.replace(/\D/g, "");
    return { countryCode: "+91", mobile: digits.slice(-10) };
  }

  for (const dial of DIAL_CODES) {
    if (cleaned.startsWith(dial)) {
      return {
        countryCode: dial,
        mobile: cleaned.slice(dial.length).replace(/\D/g, ""),
      };
    }
  }

  const genericMatch = cleaned.match(/^(\+\d{1,4})(\d+)$/);
  if (genericMatch) {
    return { countryCode: genericMatch[1], mobile: genericMatch[2] };
  }

  return { countryCode: "+91", mobile: cleaned.replace(/\D/g, "").slice(-10) };
}

const INVALID_HINT: Partial<Record<CountryCode, string>> = {
  US: "Use a valid US phone number (10 digits).",
  IN: "Use a valid 10-digit Indian mobile number (must start with 6, 7, 8, or 9).",
  GB: "Use a valid UK phone number.",
};

export function getMobilePlaceholder(countryName: string): string {
  const iso = getCountryIsoFromName(countryName) as CountryCode;
  if (!iso || iso.length !== 2) return "Enter mobile number";
  try {
    const example = getExampleNumber(iso, examples);
    if (example) return example.formatNational();
  } catch {
    /* optional */
  }
  return "Enter mobile number";
}

/**
 * Build Saleor-compatible E.164 phone — validated with the same rules Saleor uses.
 * @throws Error with user-facing message when invalid
 */
export function formatPhoneE164(
  dialCode: string,
  mobile: string,
  countryIso?: string,
): string {
  const dial = dialCode.trim().startsWith("+") ? dialCode.trim() : `+${dialCode.trim()}`;
  const isoFromName =
    countryIso && countryIso.length > 2
      ? getCountryIsoFromName(countryIso)
      : countryIso;
  const iso = resolveCountryIso(dial, isoFromName);
  const national = mobile.replace(/\D/g, "").replace(/^0+/, "");

  if (!national) {
    throw new Error("Mobile number is required.");
  }

  let parsed = parsePhoneNumberFromString(national, iso);

  if (!parsed) {
    parsed = parsePhoneNumberFromString(`${dial}${national}`);
  }

  if (!parsed) {
    parsed = parsePhoneNumberFromString(`+${national}`, iso);
  }

  if (!parsed?.isValid()) {
    throw new Error(
      INVALID_HINT[iso] ??
        "This phone number is not valid for the selected country. Check the country code and number of digits.",
    );
  }

  return parsed.format("E.164");
}
