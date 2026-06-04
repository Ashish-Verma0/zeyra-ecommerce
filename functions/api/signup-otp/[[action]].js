import { handleSignupOtpSend, handleSignupOtpVerify } from "../../../server/signupOtpHandler.mjs";

export async function onRequest(context) {
  const action = context.params.action ?? "";
  try {
    const body = await context.request.json();
    if (action === "send") {
      return Response.json(await handleSignupOtpSend(context.env, body));
    }
    if (action === "verify") {
      return Response.json(await handleSignupOtpVerify(context.env, body));
    }
    return Response.json({ ok: false, message: "Not found" }, { status: 404 });
  } catch (error) {
    return Response.json(
      { ok: false, message: error instanceof Error ? error.message : "Request failed" },
      { status: 400 },
    );
  }
}
