export type DeviceSessionStatus = "active" | "revoked";

export type RegisteredDeviceSession = {
  id: string;
  name: string;
  type: "mobile" | "desktop";
  location: string;
  operatingSystem: string;
  lastActiveAt: string;
  status: DeviceSessionStatus;
};

export type AccessLogStatus = "successful" | "unsuccessful";

export type AccessLogEntry = {
  id: string;
  datetime: string;
  ip: string;
  location: string;
  status: AccessLogStatus;
  action: "login" | "password_change";
};
