import React from "react";
import { CheckCircle, XCircle } from "lucide-react";
import { format } from "date-fns";
import { useSecuritySessions } from "@/hooks/useSecuritySessions";

const statusLabel = (status: "successful" | "unsuccessful") =>
  status === "successful" ? "Successful" : "Unsuccessful";

const AccessLogs: React.FC = () => {
  const { accessLogs, isLoading } = useSecuritySessions();

  return (
    <div className="bg-white p-6 rounded-[16px] border border-[#E7E7E7] shadow-[0px_1px_3px_0px_rgba(0,0,0,0.15)] mt-4">
      <h2 className="text-[20px] font-bold mb-4">Access Logs</h2>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b">
              <th className="py-3 text-sm font-semibold">Date & Time</th>
              <th className="py-3 text-sm font-semibold">IP Address</th>
              <th className="py-3 text-sm font-semibold">Location</th>
              <th className="py-3 text-sm font-semibold">Status</th>
            </tr>
          </thead>

          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-sm text-gray-500">
                  Loading access logs…
                </td>
              </tr>
            ) : accessLogs.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-sm text-gray-500">
                  No access logs yet. Activity appears after you sign in.
                </td>
              </tr>
            ) : (
              accessLogs.map((log) => {
                const label = statusLabel(log.status);
                const isSuccess = log.status === "successful";
                return (
                  <tr key={log.id} className="border-b">
                    <td className="py-3 text-sm">
                      {format(new Date(log.datetime), "yyyy-MM-dd hh:mm a")}
                    </td>
                    <td className="py-3 text-sm">{log.ip}</td>
                    <td className="py-3 text-sm">{log.location}</td>
                    <td className="py-3 text-sm font-medium">
                      <div
                        className={`flex items-center gap-2 ${
                          isSuccess ? "text-green-600" : "text-red-500"
                        }`}
                      >
                        {isSuccess ? <CheckCircle size={16} /> : <XCircle size={16} />}
                        {label}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AccessLogs;
