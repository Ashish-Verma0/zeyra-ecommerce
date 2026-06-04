const POSTAL_RULES: Record<
  string,
  { pattern: RegExp; label: string; placeholder: string; hint: string }
> = {
  India: {
    pattern: /^[1-9][0-9]{5}$/,
    label: "Pincode",
    placeholder: "Eg: 110001",
    hint: "Enter valid 6-digit pincode",
  },
  USA: {
    pattern: /^[0-9]{5}(-[0-9]{4})?$/,
    label: "ZIP code",
    placeholder: "Eg: 90012",
    hint: "Enter valid 5-digit US ZIP code",
  },
  "United States": {
    pattern: /^[0-9]{5}(-[0-9]{4})?$/,
    label: "ZIP code",
    placeholder: "Eg: 90012",
    hint: "Enter valid 5-digit US ZIP code",
  },
  UK: {
    pattern: /^[A-Z]{1,2}[0-9][0-9A-Z]?\s?[0-9][A-Z]{2}$/i,
    label: "Postcode",
    placeholder: "Eg: SW1A 1AA",
    hint: "Enter valid UK postcode",
  },
  "United Kingdom": {
    pattern: /^[A-Z]{1,2}[0-9][0-9A-Z]?\s?[0-9][A-Z]{2}$/i,
    label: "Postcode",
    placeholder: "Eg: SW1A 1AA",
    hint: "Enter valid UK postcode",
  },
};

const DEFAULT_RULE = POSTAL_RULES.India;

const GENERIC_RULE = {
  pattern: /^[A-Za-z0-9][A-Za-z0-9\s-]{2,11}$/,
  label: "Postal code",
  placeholder: "Eg: 110001",
  hint: "Enter a valid postal / ZIP code for your country",
};

export function getPostalCodeRule(country: string) {
  return POSTAL_RULES[country] ?? GENERIC_RULE;
}

export function validatePostalCode(country: string, value: string): true | string {
  const rule = getPostalCodeRule(country);
  const trimmed = value.trim();
  if (!trimmed) return "Postal code is required.";
  if (!rule.pattern.test(trimmed)) return rule.hint;
  return true;
}

/** Normalize for Saleor AddressInput (strip spaces for UK optional). */
export function normalizePostalCode(country: string, value: string): string {
  const trimmed = value.trim();
  if (country === "UK" || country === "United Kingdom") return trimmed.toUpperCase();
  return trimmed;
}
