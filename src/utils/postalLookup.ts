import { getCountryIsoFromName, normalizeStateForCountry } from "@/utils/addressLocationData";

export interface PostalLookupResult {
  city: string;
  state: string;
}

/** Fetch city & state from postal code (Zippopotam — free, no API key). */
export async function lookupPostalCode(
  country: string,
  postalCode: string,
): Promise<PostalLookupResult | null> {
  const zip = postalCode.trim().replace(/\s/g, "");
  if (!zip) return null;

  const iso = getCountryIsoFromName(country);
  let path: string | null = null;
  if (iso === "US" && /^[0-9]{5}$/.test(zip)) {
    path = `us/${zip}`;
  } else if (iso === "GB" && zip.length >= 5) {
    path = `gb/${encodeURIComponent(zip)}`;
  } else if (iso === "IN" && /^[1-9][0-9]{5}$/.test(zip)) {
    path = `in/${zip}`;
  }

  if (!path) return null;

  try {
    const response = await fetch(`https://api.zippopotam.us/${path}`);
    if (!response.ok) return null;

    const data = (await response.json()) as {
      places?: Array<{
        "place name"?: string;
        state?: string;
        "state abbreviation"?: string;
      }>;
    };

    const place = data.places?.[0];
    if (!place) return null;

    const city = place["place name"]?.trim() ?? "";
    const rawState = (place.state ?? place["state abbreviation"] ?? "").trim();
    const state = normalizeStateForCountry(country, rawState);

    if (!city && !state) return null;
    return { city, state };
  } catch {
    return null;
  }
}
