import { DEVICE_ID_STORAGE_KEY } from "@/constants/securityMetadata";

export type ParsedClientDevice = {
  id: string;
  name: string;
  type: "mobile" | "desktop";
  operatingSystem: string;
  location: string;
};

export type DeviceFingerprintFields = Pick<
  ParsedClientDevice,
  "name" | "type" | "operatingSystem"
>;

function detectBrowser(ua: string): string {
  if (/Edg\//i.test(ua)) return "Edge";
  if (/Firefox\//i.test(ua)) return "Firefox";
  if (/Chrome\//i.test(ua)) return "Chrome";
  if (/Safari\//i.test(ua)) return "Safari";
  return "Browser";
}

function detectOS(ua: string): string {
  if (/Windows NT/i.test(ua)) return "Windows";
  if (/Mac OS X/i.test(ua)) return "macOS";
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad/i.test(ua)) return "iOS";
  if (/Linux/i.test(ua)) return "Linux";
  return "Unknown OS";
}

export function isMobileUserAgent(ua: string = navigator.userAgent): boolean {
  return /Android|iPhone|iPad|Mobile/i.test(ua);
}

export function getSessionLocation(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return tz ? tz.replace(/_/g, " ") : "Unknown";
  } catch {
    return "Unknown";
  }
}

export function getDeviceFingerprint(d: DeviceFingerprintFields): string {
  return `${d.type}::${d.name}::${d.operatingSystem}`;
}

/** Stable per browser profile (same desktop/mobile = same id after refresh/login). */
function buildStableDeviceId(ua: string): string {
  const mobile = isMobileUserAgent(ua) ? "m" : "d";
  const raw = `${mobile}|${detectOS(ua)}|${detectBrowser(ua)}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i += 1) {
    hash = (hash * 31 + raw.charCodeAt(i)) | 0;
  }
  return `dev-${Math.abs(hash).toString(36)}-${mobile}`;
}

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server";
  const ua = navigator.userAgent;
  const stableId = buildStableDeviceId(ua);
  const stored = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
  if (!stored || stored !== stableId) {
    localStorage.setItem(DEVICE_ID_STORAGE_KEY, stableId);
  }
  return stableId;
}

export function parseCurrentClientDevice(): ParsedClientDevice {
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const browser = detectBrowser(ua);
  const os = detectOS(ua);
  const mobile = isMobileUserAgent(ua);
  return {
    id: getOrCreateDeviceId(),
    name: `${browser} (${mobile ? "Mobile" : "Desktop"})`,
    type: mobile ? "mobile" : "desktop",
    operatingSystem: os,
    location: getSessionLocation(),
  };
}

/** True when metadata row is this browser (id or fingerprint match). */
export function isSameDeviceSession(device: {
  id: string;
  name: string;
  type: "mobile" | "desktop";
  operatingSystem: string;
}): boolean {
  const current = parseCurrentClientDevice();
  return (
    device.id === current.id ||
    getDeviceFingerprint(device) === getDeviceFingerprint(current)
  );
}

export async function fetchClientIp(): Promise<string> {
  if (typeof window === "undefined") return "—";
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch("https://api.ipify.org?format=json", {
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return "—";
    const data = (await res.json()) as { ip?: string };
    return data.ip?.trim() || "—";
  } catch {
    return "—";
  }
}
