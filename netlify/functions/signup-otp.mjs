import { handleSignupOtpSend, handleSignupOtpVerify } from "../../server/signupOtpHandler.mjs";

export default async (request, context) => {
  const action = context.params?.splat ?? "";
  try {
    const body = await request.json();
    if (action === "send") {
      return Response.json(await handleSignupOtpSend(process.env, body));
    }
    if (action === "verify") {
      return Response.json(await handleSignupOtpVerify(process.env, body));
    }
    return Response.json({ ok: false, message: "Not found" }, { status: 404 });
  } catch (error) {
    return Response.json(
      { ok: false, message: error instanceof Error ? error.message : "Request failed" },
      { status: 400 },
    );
  }
};
