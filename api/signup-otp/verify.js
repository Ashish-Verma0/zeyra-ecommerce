import { handleSignupOtpRequest } from "../../server/signupOtpHandler.mjs";

export default async function handler(req, res) {
  req.url = "/api/signup-otp/verify";
  await handleSignupOtpRequest(process.env, req, res);
}
