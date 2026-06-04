import React from "react";
import iconLogout from "@/assets/logout-symbol.svg";
import IconMob from "@/assets/icon-mob.svg";
import iconLap from "@/assets/icon-lap.svg";
import { useSecuritySessions } from "@/hooks/useSecuritySessions";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

const RegisteredDevices: React.FC = () => {
  const { toast } = useToast();
  const {
    devices,
    isLoading,
    isCurrentDevice,
    logoutDevice,
    logoutAllDevices,
    isLoggingOutDevice,
    isLoggingOutAll,
  } = useSecuritySessions();

  const handleLogoutDevice = async (id: string) => {
    const device = devices.find((d) => d.id === id);
    const isThisDevice = device ? isCurrentDevice(device) : false;

    try {
      const result = await logoutDevice(id);
      if (result.signedOut || isThisDevice) {
        toast({
          title: "Logged out",
          description: "Your session was ended on Saleor and you have been signed out.",
        });
      } else {
        toast({
          title: "Device removed",
          description:
            "Device removed from your list. Saleor only supports ending the current session remotely; other devices stay signed in until their token expires.",
        });
      }
    } catch (err) {
      toast({
        title: "Could not logout device",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleLogoutAll = async () => {
    try {
      await logoutAllDevices();
      toast({
        title: "Logged out everywhere",
        description: "All sessions have been ended. Sign in again to continue.",
      });
    } catch (err) {
      toast({
        title: "Could not logout all devices",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="bg-white p-6 rounded-[16px] border border-[#E7E7E7] shadow-[0px_1px_3px_0px_rgba(0,0,0,0.15)]">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-[20px] font-bold">Registered Devices</h2>

        <button
          type="button"
          onClick={() => void handleLogoutAll()}
          disabled={isLoggingOutAll || devices.length === 0}
          className="flex text-[14px] text-[#3B1550] px-4 py-2 disabled:opacity-50"
        >
          <img src={iconLogout} alt="" /> Logout from All Devices
        </button>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <p className="text-gray-500 text-center py-4">Loading devices…</p>
        ) : devices.length === 0 ? (
          <p className="text-gray-500 text-center">No active devices. Sign in to register this browser.</p>
        ) : (
          devices.map((device) => {
            const isCurrent = isCurrentDevice(device);
            const image = device.type === "mobile" ? IconMob : iconLap;
            const lastActive = device.lastActiveAt
              ? format(new Date(device.lastActiveAt), "dd MMM yyyy, hh:mm a")
              : "—";

            return (
              <div
                key={device.id}
                className="flex items-center justify-between border border-[#DDDDDD] rounded-lg p-4 hover:shadow-sm transition"
              >
                <div className="flex items-center gap-4">
                  <img src={image} alt={device.name} className="w-12 h-12 object-contain" />

                  <div>
                    <p className="font-semibold">
                      {device.name}
                      {isCurrent && (
                        <span className="ml-2 text-xs font-normal text-[#3B1550] bg-[#EBE8EE] px-2 py-0.5 rounded">
                          This device
                        </span>
                      )}
                      <span className="block text-[14px] pb-2 font-normal">{device.operatingSystem}</span>
                    </p>
                    <p className="text-sm text-gray-500">{device.location}</p>
                    <p className="text-xs text-gray-400 mt-1">Last active: {lastActive}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void handleLogoutDevice(device.id)}
                  disabled={isLoggingOutDevice}
                  className="flex text-sm bg-[#EBE8EE] px-3 py-1 rounded-md disabled:opacity-50"
                >
                  <img src={iconLogout} alt="" /> Logout
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default RegisteredDevices;
