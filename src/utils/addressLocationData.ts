import { City, Country, State } from "country-state-city";

/** US state abbreviation → full name (Saleor often stores countryArea as abbrev). */
export const US_STATE_NAMES: Record<string, string> = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
  DC: "District of Columbia",
};

const LEGACY_COUNTRY_ALIASES: Record<string, string> = {
  India: "IN",
  USA: "US",
  US: "US",
  UK: "GB",
  "United States": "US",
  "United States of America": "US",
  "United Kingdom": "GB",
};

const ISO_TO_LEGACY_NAME: Record<string, string> = {
  IN: "India",
  US: "United States",
  GB: "United Kingdom",
};

export const COUNTRY_OPTIONS: string[] = Country.getAllCountries()
  .map((c) => c.name)
  .sort((a, b) => a.localeCompare(b));

export function getCountryIsoFromName(country: string): string {
  const trimmed = country?.trim() ?? "";
  if (!trimmed) return "";
  if (LEGACY_COUNTRY_ALIASES[trimmed]) return LEGACY_COUNTRY_ALIASES[trimmed];
  if (trimmed.length === 2) {
    const byIso = Country.getCountryByCode(trimmed.toUpperCase());
    if (byIso) return byIso.isoCode;
  }
  const match = Country.getAllCountries().find(
    (c) => c.name.toLowerCase() === trimmed.toLowerCase(),
  );
  return match?.isoCode ?? "";
}

export function getCountryNameFromIso(iso: string): string {
  const code = iso?.trim().toUpperCase();
  if (!code) return "";
  const found = Country.getCountryByCode(code);
  if (found) return found.name;
  return ISO_TO_LEGACY_NAME[code] ?? code;
}

export function getDefaultDialCodeForCountry(country: string): string {
  const iso = getCountryIsoFromName(country);
  if (!iso) return "+91";
  const c = Country.getCountryByCode(iso);
  if (!c?.phonecode) return "+91";
  const code = c.phonecode.replace(/\D/g, "");
  return code ? `+${code}` : "+91";
}

export function getStateIso(country: string, stateName: string): string {
  const countryIso = getCountryIsoFromName(country);
  const trimmed = stateName?.trim() ?? "";
  if (!countryIso || !trimmed) return "";

  const states = State.getStatesOfCountry(countryIso);
  const normalized = normalizeStateForCountry(country, trimmed);

  const byName = states.find(
    (s) => s.name.toLowerCase() === normalized.toLowerCase(),
  );
  if (byName) return byName.isoCode;

  if (countryIso === "US") {
    const upper = trimmed.toUpperCase();
    if (US_STATE_NAMES[upper]) {
      const full = US_STATE_NAMES[upper];
      const match = states.find((s) => s.name === full);
      if (match) return match.isoCode;
    }
  }

  const byIso = states.find((s) => s.isoCode.toLowerCase() === trimmed.toLowerCase());
  return byIso?.isoCode ?? "";
}

export function normalizeStateForCountry(country: string, state: string): string {
  const trimmed = state?.trim() ?? "";
  if (!trimmed) return "";
  const countryIso = getCountryIsoFromName(country);
  if (countryIso === "US" || country === "USA" || country === "United States") {
    const upper = trimmed.toUpperCase();
    if (US_STATE_NAMES[upper]) return US_STATE_NAMES[upper];
    const match = Object.values(US_STATE_NAMES).find(
      (name) => name.toLowerCase() === trimmed.toLowerCase(),
    );
    return match ?? trimmed;
  }
  return trimmed;
}

export function withCurrentOption(options: string[], current?: string): string[] {
  const value = current?.trim();
  if (!value) return options;
  if (options.some((o) => o.toLowerCase() === value.toLowerCase())) return options;
  return [value, ...options];
}

/** Match saved value to dropdown option (case/spacing) so `<select value>` renders selected. */
export function resolveOptionValue(options: string[], current?: string): string {
  const value = current?.trim() ?? "";
  if (!value) return "";
  const match = options.find((o) => o.toLowerCase() === value.toLowerCase());
  return match ?? value;
}

export function getStatesForCountry(country: string, currentState?: string): string[] {
  const iso = getCountryIsoFromName(country);
  if (!iso) return withCurrentOption([], currentState);
  const states = State.getStatesOfCountry(iso)
    .map((s) => s.name)
    .sort((a, b) => a.localeCompare(b));
  const normalized = normalizeStateForCountry(country, currentState ?? "");
  return withCurrentOption(states, normalized || currentState);
}

export function getCitiesForState(
  country: string,
  state: string,
  currentCity?: string,
): string[] {
  const countryIso = getCountryIsoFromName(country);
  const stateIso = getStateIso(country, state);
  if (!countryIso || !stateIso) {
    return withCurrentOption([], currentCity);
  }
  const cities = City.getCitiesOfState(countryIso, stateIso)
    .map((c) => c.name)
    .filter(Boolean);
  const unique = [...new Set(cities)].sort((a, b) => a.localeCompare(b));
  return withCurrentOption(unique, currentCity);
}

/** Dial codes for mobile field (unique codes, sorted). */
export function getDialCodeOptions(): { value: string; label: string }[] {
  const seen = new Set<string>();
  const options: { value: string; label: string }[] = [];

  for (const c of Country.getAllCountries()) {
    const raw = c.phonecode?.trim();
    if (!raw) continue;
    const value = raw.startsWith("+") ? raw : `+${raw}`;
    if (seen.has(value)) continue;
    seen.add(value);
    options.push({ value, label: `${value} (${c.name})` });
  }

  return options.sort((a, b) => a.value.localeCompare(b.value, undefined, { numeric: true }));
}
