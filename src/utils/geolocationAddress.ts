import {
  getCountryNameFromIso,
  getDefaultDialCodeForCountry,
  getStatesForCountry,
  normalizeStateForCountry,
} from "@/utils/addressLocationData";

export type DetectedAddressFields = {
  country: string;
  state: string;
  city: string;
  pincode: string;
  address1: string;
  address2: string;
  countryCode: string;
};

type BigDataCloudReverse = {
  countryName?: string;
  countryCode?: string;
  principalSubdivision?: string;
  city?: string;
  locality?: string;
  postcode?: string;
  street?: string;
  streetNumber?: string;
};

const REVERSE_GEOCODE_URL = "https://api.bigdatacloud.net/data/reverse-geocode-client";
const GEO_TIMEOUT_MS = 15_000;

function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Location is not supported on this device or browser."));
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: GEO_TIMEOUT_MS,
      maximumAge: 60_000,
    });
  });
}

function geolocationErrorMessage(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return "Location permission denied. Allow location access in browser settings and try again.";
    case error.POSITION_UNAVAILABLE:
      return "Could not detect your location. Check GPS / network and try again.";
    case error.TIMEOUT:
      return "Location request timed out. Please try again.";
    default:
      return "Could not detect your location.";
  }
}

function buildAddressLine1(data: BigDataCloudReverse): string {
  const street = [data.streetNumber, data.street].filter(Boolean).join(" ").trim();
  if (street) return street;
  return (data.locality ?? "").trim();
}

function matchStateOption(country: string, state: string): string {
  if (!state) return "";
  const options = getStatesForCountry(country, state);
  const lower = state.toLowerCase();
  const exact = options.find((s) => s.toLowerCase() === lower);
  if (exact) return exact;
  const contains = options.find(
    (s) => s.toLowerCase().includes(lower) || lower.includes(s.toLowerCase()),
  );
  return contains ?? state;
}

async function reverseGeocode(lat: number, lon: number): Promise<DetectedAddressFields> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    localityLanguage: "en",
  });

  const response = await fetch(`${REVERSE_GEOCODE_URL}?${params.toString()}`);
  if (!response.ok) {
    throw new Error("Could not resolve address from your location. Try filling manually.");
  }

  const data = (await response.json()) as BigDataCloudReverse;
  const iso = (data.countryCode ?? "").toUpperCase();
  const country = iso
    ? getCountryNameFromIso(iso)
    : (data.countryName?.trim() ?? "");

  if (!country) {
    throw new Error("Could not detect country from your location.");
  }

  const rawState = (data.principalSubdivision ?? "").trim();
  const state = matchStateOption(country, normalizeStateForCountry(country, rawState));
  const city = (data.city ?? data.locality ?? "").trim();
  const pincode = (data.postcode ?? "").trim();
  const address1 = buildAddressLine1(data);

  return {
    country,
    state,
    city,
    pincode,
    address1,
    address2: "",
    countryCode: getDefaultDialCodeForCountry(country),
  };
}

/** Browser GPS + reverse geocode → address form fields. */
export async function detectAddressFromCurrentLocation(): Promise<DetectedAddressFields> {
  try {
    const position = await getCurrentPosition();
    return reverseGeocode(position.coords.latitude, position.coords.longitude);
  } catch (error) {
    if (error instanceof GeolocationPositionError) {
      throw new Error(geolocationErrorMessage(error));
    }
    throw error instanceof Error ? error : new Error("Could not detect location.");
  }
}
