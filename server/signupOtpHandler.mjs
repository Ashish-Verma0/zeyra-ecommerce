/**
 * Signup OTP — shared by Vite dev middleware and optional standalone server.
 * Set RESEND_API_KEY + OTP_EMAIL_FROM in .env for real emails (localhost + production).
 */

const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_LEN = 4;
const store = new Map();

function normalizeEmail(email) {
  return String(email ?? "")
    .trim()
    .toLowerCase();
}

function generateCode() {
  return String(Math.floor(10 ** (OTP_LEN - 1) + Math.random() * 9 * 10 ** (OTP_LEN - 1)));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

function json(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

async function sendEmail(env, { to, code, firstName }) {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) return { sent: false, reason: "no_resend_key" };

  const from = env.OTP_EMAIL_FROM?.trim() || "onboarding@resend.dev";
  const name = firstName?.trim() || "there";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Your Zeyra verification code",
      html: `
        <div style="font-family:Helvetica,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px">
          <h2 style="color:#3B1550;margin:0 0 16px">Verify your email</h2>
          <p style="color:#444;line-height:1.5">Hi ${name},</p>
          <p style="color:#444;line-height:1.5">Use this code to continue registration:</p>
          <p style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#3B1550;margin:24px 0">${code}</p>
          <p style="color:#888;font-size:13px">This code expires in 10 minutes. If you did not sign up, ignore this email.</p>
        </div>
      `,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Resend API error (${response.status})`);
  }

  return { sent: true };
}

export async function handleSignupOtpSend(env, { email, firstName }) {
  const normalized = normalizeEmail(email);
  if (!normalized || !normalized.includes("@")) {
    throw new Error("A valid email address is required.");
  }

  const code = generateCode();
  store.set(normalized, { code, expiresAt: Date.now() + OTP_TTL_MS });

  let emailResult = { sent: false, reason: "no_resend_key" };
  try {
    emailResult = await sendEmail(env, { to: normalized, code, firstName });
  } catch (error) {
    store.delete(normalized);
    throw error;
  }

  const isDev = env.NODE_ENV !== "production";
  const exposeDevCode = isDev && !emailResult.sent;

  return {
    ok: true,
    message: emailResult.sent
      ? "Verification code sent to your email."
      : exposeDevCode
        ? "Email service not configured — use the code shown below (development only)."
        : "Verification code could not be sent. Check email configuration.",
    emailSent: emailResult.sent,
    devCode: exposeDevCode ? code : undefined,
  };
}

export async function handleSignupOtpVerify(env, { email, code }) {
  const normalized = normalizeEmail(email);
  const entered = String(code ?? "").trim();
  const record = store.get(normalized);

  if (!record || Date.now() > record.expiresAt) {
    store.delete(normalized);
    return { ok: false, verified: false };
  }

  if (record.code !== entered) {
    return { ok: true, verified: false };
  }

  store.delete(normalized);
  return { ok: true, verified: true };
}

async function handleSignupOtpRequest(env, req, res) {
  const url = req.url?.split("?")[0] ?? "";

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.end();
    return;
  }

  if (req.method !== "POST") {
    json(res, 405, { ok: false, message: "Method not allowed" });
    return;
  }

  try {
    const body = await readBody(req);

    if (url === "/api/signup-otp/send") {
      const result = await handleSignupOtpSend(env, body);
      json(res, 200, result);
      return;
    }

    if (url === "/api/signup-otp/verify") {
      const result = await handleSignupOtpVerify(env, body);
      json(res, 200, result);
      return;
    }

    json(res, 404, { ok: false, message: "Not found" });
  } catch (error) {
    json(res, 400, {
      ok: false,
      message: error instanceof Error ? error.message : "Request failed",
    });
  }
}

/** Connect-style middleware for Vite / Node HTTP server. */
export function createSignupOtpMiddleware(env = process.env) {
  return function signupOtpMiddleware(req, res, next) {
    const url = req.url?.split("?")[0] ?? "";
    if (!url.startsWith("/api/signup-otp/")) {
      next();
      return;
    }
    void handleSignupOtpRequest(env, req, res);
  };
}
