import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS, GRAPHQL_QUERIES } from "@/api/apiRoutes";
import {
  ACCESS_LOGS_METADATA_KEY,
  MAX_ACCESS_LOGS,
  MAX_REGISTERED_DEVICES,
  PENDING_ACCESS_LOGS_STORAGE_KEY,
  REGISTERED_DEVICES_METADATA_KEY,
} from "@/constants/securityMetadata";
import type {
  AccessLogEntry,
  AccessLogStatus,
  RegisteredDeviceSession,
} from "@/types/securitySessions";
import {
  fetchClientIp,
  getDeviceFingerprint,
  getOrCreateDeviceId,
  isSameDeviceSession,
  parseCurrentClientDevice,
} from "@/utils/deviceSession";
import { tokenService } from "@/utils/tokenService";

type MetadataItem = { key: string; value: string };

type PendingAccessLog = {
  email: string;
  status: AccessLogStatus;
  datetime: string;
  action: AccessLogEntry["action"];
};

const parseDevices = (metadata: MetadataItem[] | undefined): RegisteredDeviceSession[] => {
  const entry = metadata?.find((m) => m.key === REGISTERED_DEVICES_METADATA_KEY);
  if (!entry?.value) return [];
  try {
    const parsed = JSON.parse(entry.value) as RegisteredDeviceSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

function dedupeDevices(devices: RegisteredDeviceSession[]): RegisteredDeviceSession[] {
  const byFingerprint = new Map<string, RegisteredDeviceSession>();
  for (const device of devices) {
    const fp = getDeviceFingerprint(device);
    const prev = byFingerprint.get(fp);
    if (
      !prev ||
      new Date(device.lastActiveAt).getTime() > new Date(prev.lastActiveAt).getTime()
    ) {
      byFingerprint.set(fp, device);
    }
  }
  return Array.from(byFingerprint.values()).sort(
    (a, b) => new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime(),
  );
}

const LOGIN_LOG_DEDUPE_MS = 15 * 60 * 1000;

function isDuplicateLoginLog(logs: AccessLogEntry[], candidate: AccessLogEntry): boolean {
  const candidateTime = new Date(candidate.datetime).getTime();
  return logs.some((log) => {
    if (log.action !== "login" || log.status !== candidate.status || log.ip !== candidate.ip) {
      return false;
    }
    return Math.abs(new Date(log.datetime).getTime() - candidateTime) < LOGIN_LOG_DEDUPE_MS;
  });
}

const parseLogs = (metadata: MetadataItem[] | undefined): AccessLogEntry[] => {
  const entry = metadata?.find((m) => m.key === ACCESS_LOGS_METADATA_KEY);
  if (!entry?.value) return [];
  try {
    const parsed = JSON.parse(entry.value) as AccessLogEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const readPendingLogs = (email: string): PendingAccessLog[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PENDING_ACCESS_LOGS_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as PendingAccessLog[]) : [];
    return all.filter((l) => l.email.toLowerCase() === email.toLowerCase());
  } catch {
    return [];
  }
};

const clearPendingLogsForEmail = (email: string) => {
  if (typeof window === "undefined") return;
  try {
    const raw = localStorage.getItem(PENDING_ACCESS_LOGS_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as PendingAccessLog[]) : [];
    const next = all.filter((l) => l.email.toLowerCase() !== email.toLowerCase());
    if (next.length) {
      localStorage.setItem(PENDING_ACCESS_LOGS_STORAGE_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(PENDING_ACCESS_LOGS_STORAGE_KEY);
    }
  } catch {
    localStorage.removeItem(PENDING_ACCESS_LOGS_STORAGE_KEY);
  }
};

export function queuePendingAccessLog(
  email: string,
  status: AccessLogStatus,
  action: AccessLogEntry["action"] = "login",
) {
  if (typeof window === "undefined") return;
  const entry: PendingAccessLog = {
    email: email.trim().toLowerCase(),
    status,
    datetime: new Date().toISOString(),
    action,
  };
  try {
    const raw = localStorage.getItem(PENDING_ACCESS_LOGS_STORAGE_KEY);
    const all = raw ? (JSON.parse(raw) as PendingAccessLog[]) : [];
    all.push(entry);
    localStorage.setItem(PENDING_ACCESS_LOGS_STORAGE_KEY, JSON.stringify(all.slice(-20)));
  } catch {
    localStorage.setItem(PENDING_ACCESS_LOGS_STORAGE_KEY, JSON.stringify([entry]));
  }
}

async function loadMetadata(): Promise<MetadataItem[]> {
  const response = await axiosInstance.post("", { query: GRAPHQL_QUERIES.USER_PROFILE });
  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "Failed to load profile");
  }
  return (response.data?.data?.me?.metadata ?? []) as MetadataItem[];
}

export async function persistSecurityMetadata(
  devices: RegisteredDeviceSession[],
  logs: AccessLogEntry[],
): Promise<void> {
  const existing = await loadMetadata();
  const filtered = existing.filter(
    (m) => m.key !== REGISTERED_DEVICES_METADATA_KEY && m.key !== ACCESS_LOGS_METADATA_KEY,
  );

  const response = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.ACCOUNT_UPDATE,
    variables: {
      input: {
        metadata: [
          ...filtered,
          { key: REGISTERED_DEVICES_METADATA_KEY, value: JSON.stringify(devices) },
          { key: ACCESS_LOGS_METADATA_KEY, value: JSON.stringify(logs) },
        ],
      },
    },
  });

  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "Failed to save security data");
  }
  const errors = response.data?.data?.accountUpdate?.errors;
  if (errors?.length) throw new Error(errors[0]?.message || "Failed to save security data");
}

function buildAccessLog(
  status: AccessLogStatus,
  action: AccessLogEntry["action"],
  ip: string,
  location: string,
  datetime?: string,
): AccessLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    datetime: datetime ?? new Date().toISOString(),
    ip,
    location,
    status,
    action,
  };
}

function mergeDevices(
  existing: RegisteredDeviceSession[],
  current: ReturnType<typeof parseCurrentClientDevice>,
): RegisteredDeviceSession[] {
  const now = new Date().toISOString();
  const active = dedupeDevices(existing.filter((d) => d.status === "active"));
  const currentFp = getDeviceFingerprint(current);

  const withoutSameDevice = active.filter(
    (d) => d.id !== current.id && getDeviceFingerprint(d) !== currentFp,
  );

  const updated: RegisteredDeviceSession = {
    id: current.id,
    name: current.name,
    type: current.type,
    location: current.location,
    operatingSystem: current.operatingSystem,
    lastActiveAt: now,
    status: "active",
  };

  return dedupeDevices([updated, ...withoutSameDevice]).slice(0, MAX_REGISTERED_DEVICES);
}

function mergeLogs(
  existing: AccessLogEntry[],
  additions: AccessLogEntry[],
): AccessLogEntry[] {
  const uniqueAdditions = additions.filter(
    (entry) => !isDuplicateLoginLog(existing, entry),
  );
  if (!uniqueAdditions.length) return existing.slice(0, MAX_ACCESS_LOGS);

  return [...uniqueAdditions, ...existing]
    .sort((a, b) => new Date(b.datetime).getTime() - new Date(a.datetime).getTime())
    .slice(0, MAX_ACCESS_LOGS);
}

let securitySessionSyncInFlight: Promise<void> | null = null;
let lastSecuritySessionSyncAt = 0;
const SECURITY_SYNC_COOLDOWN_MS = 5_000;

async function syncSecuritySessionAfterLogin(email: string): Promise<void> {
  if (!tokenService.isAuthenticated()) return;

  const normalizedEmail = email.trim().toLowerCase();
  const client = parseCurrentClientDevice();
  getOrCreateDeviceId();

  const [metadata, ip] = await Promise.all([loadMetadata(), fetchClientIp()]);
  const devices = dedupeDevices(parseDevices(metadata).filter((d) => d.status === "active"));
  const logs = parseLogs(metadata);
  const location = client.location;

  const pending = readPendingLogs(normalizedEmail).map((p) =>
    buildAccessLog(p.status, p.action, ip, location, p.datetime),
  );
  clearPendingLogsForEmail(normalizedEmail);

  const successLog = buildAccessLog("successful", "login", ip, location);
  const nextDevices = mergeDevices(devices, client);
  const nextLogs = mergeLogs(logs, [...pending, successLog]);

  await persistSecurityMetadata(nextDevices, nextLogs);
}

/** Call after successful login — registers device + writes access log(s). */
export async function recordSecuritySessionAfterLogin(email: string): Promise<void> {
  const now = Date.now();
  if (securitySessionSyncInFlight) {
    return securitySessionSyncInFlight;
  }
  if (now - lastSecuritySessionSyncAt < SECURITY_SYNC_COOLDOWN_MS) {
    return;
  }

  securitySessionSyncInFlight = syncSecuritySessionAfterLogin(email)
    .then(() => {
      lastSecuritySessionSyncAt = Date.now();
    })
    .finally(() => {
      securitySessionSyncInFlight = null;
    });

  return securitySessionSyncInFlight;
}

/** Log password change attempts while authenticated. */
export async function recordPasswordChangeAccessLog(success: boolean): Promise<void> {
  if (!tokenService.isAuthenticated()) return;
  const client = parseCurrentClientDevice();
  const ip = await fetchClientIp();
  const metadata = await loadMetadata();
  const logs = parseLogs(metadata);
  const entry = buildAccessLog(
    success ? "successful" : "unsuccessful",
    "password_change",
    ip,
    client.location,
  );
  await persistSecurityMetadata(parseDevices(metadata), mergeLogs(logs, [entry]));
}

export { parseDevices, parseLogs, dedupeDevices, isSameDeviceSession };
