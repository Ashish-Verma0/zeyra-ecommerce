const VERIFIED_PREFIX = "zeyra_signup_otp_verified:";
const LOCAL_OTP_PREFIX = "zeyra_signup_otp_local:";
const OTP_TTL_MS = 10 * 60 * 1000;
export const SIGNUP_OTP_LENGTH = 4;

export type RequestSignupOtpResult = {
  ok: boolean;
  message: string;
  emailSent: boolean;
  devCode?: string;
};

type LocalOtpRecord = { code: string; expiresAt: number };

function localOtpKey(email: string) {
  return `${LOCAL_OTP_PREFIX}${email.trim().toLowerCase()}`;
}

function verifiedKey(email: string) {
  return `${VERIFIED_PREFIX}${email.trim().toLowerCase()}`;
}

function generateCode(): string {
  return String(Math.floor(10 ** (SIGNUP_OTP_LENGTH - 1) + Math.random() * 9 * 10 ** (SIGNUP_OTP_LENGTH - 1)));
}

function storeLocalOtp(email: string, code: string) {
  const payload: LocalOtpRecord = { code, expiresAt: Date.now() + OTP_TTL_MS };
  sessionStorage.setItem(localOtpKey(email), JSON.stringify(payload));
}

function readLocalOtp(email: string): LocalOtpRecord | null {
  try {
    const raw = sessionStorage.getItem(localOtpKey(email));
    if (!raw) return null;
    return JSON.parse(raw) as LocalOtpRecord;
  } catch {
    return null;
  }
}

function requestLocalOtp(email: string, firstName?: string): RequestSignupOtpResult {
  const code = generateCode();
  storeLocalOtp(email, code);
  const name = firstName?.trim() || "there";
  if (import.meta.env.DEV) {
    console.info(`[signup-otp] Local dev OTP for ${email}: ${code}`);
  }
  return {
    ok: true,
    message: import.meta.env.DEV
      ? `Verification code ready (development). Hi ${name}, use the code shown below.`
      : "Verification code generated. Check your email or contact support if you did not receive it.",
    emailSent: false,
    devCode: import.meta.env.DEV ? code : undefined,
  };
}

function verifyLocalOtp(email: string, entered: string): boolean {
  const record = readLocalOtp(email);
  if (!record || Date.now() > record.expiresAt) {
    sessionStorage.removeItem(localOtpKey(email));
    return false;
  }
  const ok = record.code === entered.trim();
  if (ok) sessionStorage.removeItem(localOtpKey(email));
  return ok;
}

function getOtpApiBase(): string {
  const fromEnv = import.meta.env.VITE_SIGNUP_OTP_API_URL as string | undefined;
  if (fromEnv?.trim()) {
    return fromEnv.trim().replace(/\/$/, "");
  }
  return "/api/signup-otp";
}

async function postJson<T>(path: string, body: Record<string, string>): Promise<T> {
  const base = getOtpApiBase();
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error(
      "Could not reach the verification service. Restart the dev server or set RESEND_API_KEY in .env for email delivery.",
    );
  }

  const text = await response.text();
  let data: T & { ok?: boolean; message?: string };
  try {
    data = JSON.parse(text) as T & { ok?: boolean; message?: string };
  } catch {
    throw new Error(
      response.status === 404
        ? "Verification API not found. Run `npm run dev` (includes OTP API) or `npm run otp-server` in another terminal."
        : "Invalid response from verification service.",
    );
  }

  if (!response.ok || data.ok === false) {
    throw new Error(data.message || "Verification request failed.");
  }

  return data;
}

/** Send OTP to user's email (Resend when configured; dev fallback when not). */
export async function requestSignupOtp(
  email: string,
  firstName?: string,
): Promise<RequestSignupOtpResult> {
  const e = email.trim().toLowerCase();
  if (!e) {
    throw new Error("Email is required.");
  }

  try {
    const result = await postJson<RequestSignupOtpResult>("/send", {
      email: e,
      firstName: firstName?.trim() ?? "",
    });
    if (!result.ok) {
      throw new Error(result.message || "Failed to send verification code.");
    }
    return result;
  } catch (error) {
    if (import.meta.env.DEV) {
      return requestLocalOtp(e, firstName);
    }
    throw error instanceof Error ? error : new Error("Failed to send verification code.");
  }
}

/** Verify OTP entered by user. */
export async function verifySignupOtp(email: string, entered: string): Promise<boolean> {
  const e = email.trim().toLowerCase();

  try {
    const result = await postJson<{ ok: boolean; verified: boolean }>("/verify", {
      email: e,
      code: entered.trim(),
    });
    if (result.verified) {
      sessionStorage.setItem(verifiedKey(e), String(Date.now()));
    }
    return Boolean(result.verified);
  } catch {
    const localOk = verifyLocalOtp(e, entered);
    if (localOk) {
      sessionStorage.setItem(verifiedKey(e), String(Date.now()));
    }
    return localOk;
  }
}

export function isSignupOtpVerified(email: string): boolean {
  return Boolean(sessionStorage.getItem(verifiedKey(email.trim().toLowerCase())));
}

export function clearSignupOtpVerification(email: string): void {
  const e = email.trim().toLowerCase();
  sessionStorage.removeItem(verifiedKey(e));
  sessionStorage.removeItem(localOtpKey(e));
}

export function clearSignupOtp(email: string): void {
  clearSignupOtpVerification(email);
}
