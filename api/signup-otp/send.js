import { handleSignupOtpRequest } from "../../server/signupOtpHandler.mjs";

export default async function handler(req, res) {
  req.url = "/api/signup-otp/send";
  await handleSignupOtpRequest(process.env, req, res);
}
