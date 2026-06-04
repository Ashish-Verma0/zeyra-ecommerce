import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_QUERIES } from "@/api/apiRoutes";
import type { AccessLogEntry, RegisteredDeviceSession } from "@/types/securitySessions";
import {
  getDeviceFingerprint,
  getOrCreateDeviceId,
  isSameDeviceSession,
} from "@/utils/deviceSession";
import {
  dedupeDevices,
  parseDevices,
  parseLogs,
  persistSecurityMetadata,
} from "@/utils/securityMetadata";
import { performUserLogout } from "@/utils/userLogout";
import { tokenService } from "@/utils/tokenService";

export const securitySessionsQueryKey = ["security-sessions"] as const;

function revokeDeviceInList(
  devices: RegisteredDeviceSession[],
  target: RegisteredDeviceSession,
  revokeFingerprintMatches: boolean,
): RegisteredDeviceSession[] {
  const targetFp = getDeviceFingerprint(target);
  return devices.map((d) => {
    const matchesId = d.id === target.id;
    const matchesFp =
      revokeFingerprintMatches && getDeviceFingerprint(d) === targetFp;
    if (matchesId || matchesFp) {
      return { ...d, status: "revoked" as const };
    }
    return d;
  });
}

export const useSecuritySessions = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const currentDeviceId = getOrCreateDeviceId();

  const query = useQuery({
    queryKey: securitySessionsQueryKey,
    queryFn: async (): Promise<{
      devices: RegisteredDeviceSession[];
      logs: AccessLogEntry[];
    }> => {
      if (!tokenService.isAuthenticated()) {
        return { devices: [], logs: [] };
      }
      const response = await axiosInstance.post("", { query: GRAPHQL_QUERIES.USER_PROFILE });
      if (response.data?.errors?.length) {
        throw new Error(response.data.errors[0]?.message || "Failed to load security sessions");
      }
      const metadata = response.data?.data?.me?.metadata as
        | Array<{ key: string; value: string }>
        | undefined;
      const allDevices = parseDevices(metadata);
      const activeRaw = allDevices.filter((d) => d.status === "active");
      const devices = dedupeDevices(activeRaw);
      const logs = parseLogs(metadata);

      if (devices.length < activeRaw.length) {
        const revoked = allDevices.filter((d) => d.status === "revoked");
        void persistSecurityMetadata([...devices, ...revoked], logs).then(() => {
          void queryClient.invalidateQueries({ queryKey: securitySessionsQueryKey });
        });
      }

      return { devices, logs };
    },
    enabled: tokenService.isAuthenticated(),
    staleTime: 15_000,
    refetchOnMount: "always",
  });

  const logoutDeviceMutation = useMutation({
    mutationFn: async (deviceId: string) => {
      const metadata = (
        await axiosInstance.post("", { query: GRAPHQL_QUERIES.USER_PROFILE })
      ).data?.data?.me?.metadata as Array<{ key: string; value: string }> | undefined;

      const allDevices = parseDevices(metadata);
      const target = allDevices.find((d) => d.id === deviceId);
      if (!target) {
        throw new Error("Device not found");
      }

      const isCurrentSession = isSameDeviceSession(target);
      const logs = parseLogs(metadata);

      if (isCurrentSession) {
        const revokedDevices = revokeDeviceInList(allDevices, target, true);
        await persistSecurityMetadata(revokedDevices, logs);
        await performUserLogout(queryClient);
        return { deviceId, signedOut: true as const };
      }

      const revokedDevices = revokeDeviceInList(allDevices, target, false);
      await persistSecurityMetadata(revokedDevices, logs);
      return { deviceId, signedOut: false as const };
    },
    onSuccess: (result) => {
      if (result.signedOut) {
        navigate("/", { replace: true });
        return;
      }
      void queryClient.invalidateQueries({ queryKey: securitySessionsQueryKey });
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: async () => {
      const metadata = (
        await axiosInstance.post("", { query: GRAPHQL_QUERIES.USER_PROFILE })
      ).data?.data?.me?.metadata as Array<{ key: string; value: string }> | undefined;

      const devices = parseDevices(metadata).map((d) => ({
        ...d,
        status: "revoked" as const,
      }));
      const logs = parseLogs(metadata);
      await persistSecurityMetadata(devices, logs);
      await performUserLogout(queryClient);
    },
    onSuccess: () => {
      navigate("/", { replace: true });
    },
  });

  const activeDevices = (query.data?.devices ?? []).filter((d) => d.status === "active");
  const accessLogs = query.data?.logs ?? [];

  const isCurrentDevice = (device: RegisteredDeviceSession) => isSameDeviceSession(device);

  return {
    devices: activeDevices,
    accessLogs,
    isLoading: query.isLoading,
    isError: query.isError,
    currentDeviceId,
    isCurrentDevice,
    logoutDevice: logoutDeviceMutation.mutateAsync,
    logoutAllDevices: logoutAllMutation.mutateAsync,
    isLoggingOutDevice: logoutDeviceMutation.isPending,
    isLoggingOutAll: logoutAllMutation.isPending,
  };
};
