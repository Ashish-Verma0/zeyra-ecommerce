import { FormEvent } from "react";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { cn } from "@/lib/utils";
import { SIGNUP_OTP_LENGTH } from "@/utils/signupOtp";

type OtpStepProps = {
  otp: string;
  setOtp: (value: string) => void;
  otpSeconds: number;
  onResend: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  emailHint?: string;
  errorMessage?: string | null;
  infoMessage?: string | null;
  devCodeHint?: string | null;
  isSending?: boolean;
  isVerifying?: boolean;
  isResendDisabled?: boolean;
};

const slotClass = cn(
  "relative flex h-[48px] w-full min-h-[48px] items-center justify-center rounded-lg border border-[#3B1550]/70 bg-white",
  "text-center text-[clamp(1.05rem,5vw,1.35rem)] font-semibold tabular-nums text-[#111] shadow-sm",
  "sm:h-[56px] sm:rounded-[8px] md:h-[60px] md:text-xl",
);

const OtpStep = ({
  otp,
  setOtp,
  otpSeconds,
  onResend,
  onSubmit,
  emailHint,
  errorMessage,
  infoMessage,
  devCodeHint,
  isSending = false,
  isVerifying = false,
  isResendDisabled = false,
}: OtpStepProps) => {
  const mm = Math.floor(otpSeconds / 60)
    .toString()
    .padStart(2, "0");
  const ss = (otpSeconds % 60).toString().padStart(2, "0");

  return (
    <div className="mx-auto flex w-full max-w-[min(100%,738px)] flex-col items-center px-3 pb-8 pt-4 sm:px-4 sm:pt-6 md:px-6">
      <header className="mb-6 w-full max-w-[min(100%,680px)] text-center sm:mb-8">
        <h1 className="font-['Helvetica',Arial,sans-serif] text-[clamp(1.25rem,4vw,1.75rem)] font-bold leading-tight tracking-tight text-[#212126] sm:text-[28px] md:text-[34px]">
          Verify your email
        </h1>
        <p className="mx-auto mt-2 max-w-[min(100%,520px)] font-['Helvetica',Arial,sans-serif] text-[13px] font-normal leading-relaxed text-[#4a4a52] sm:mt-3 sm:max-w-[440px] sm:text-[15px] sm:leading-7 md:text-[16px]">
          Enter the {SIGNUP_OTP_LENGTH}-digit code we sent to your email address.
        </p>
        {emailHint ? (
          <p className="mt-2 text-[12px] font-medium text-[#6b6b76] sm:text-[13px]">Sent to {emailHint}</p>
        ) : null}
      </header>

      <form
        onSubmit={onSubmit}
        className="w-full max-w-[min(100%,738px)] rounded-2xl border border-[#e8e8ed] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.06)] sm:p-6 md:p-8"
      >
        {infoMessage && !errorMessage ? (
          <p className="mb-4 text-center text-[13px] text-[#166534]">{infoMessage}</p>
        ) : null}

        {devCodeHint ? (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-center text-[13px] text-amber-900">
            <strong>Development:</strong> email not configured. Your code is{" "}
            <span className="font-mono text-lg font-bold tracking-widest">{devCodeHint}</span>
          </div>
        ) : null}

        <div className="mx-auto w-full max-w-[min(100%,674px)]">
          <InputOTP
            maxLength={SIGNUP_OTP_LENGTH}
            value={otp}
            onChange={setOtp}
            pattern={REGEXP_ONLY_DIGITS}
            inputMode="numeric"
            autoComplete="one-time-code"
            disabled={isVerifying}
            containerClassName="flex w-full min-w-0 justify-center"
            className="w-full min-w-0"
          >
            <InputOTPGroup className="grid w-full grid-cols-4 gap-2 sm:gap-3 md:gap-[13px]">
              {Array.from({ length: SIGNUP_OTP_LENGTH }, (_, i) => (
                <InputOTPSlot key={i} index={i} className={slotClass} />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>

        {errorMessage ? (
          <p className="mx-auto mt-3 max-w-[674px] text-center text-[13px] font-medium text-red-600" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="mx-auto mt-4 flex w-full max-w-[674px] flex-col gap-3 text-[13px] sm:mt-5 sm:flex-row sm:items-center sm:justify-between sm:text-[14px]">
          <p className="text-[#76767b] sm:text-[14px]">
            Code expires in{" "}
            <span className="font-semibold text-[#e02020]" style={{ fontVariantNumeric: "tabular-nums" }}>
              {mm}:{ss}
            </span>
          </p>
          <button
            type="button"
            onClick={onResend}
            disabled={isResendDisabled || isSending}
            className="w-fit shrink-0 font-bold text-[#3B1550] underline underline-offset-2 disabled:opacity-40 sm:text-[14px]"
          >
            {isSending ? "Sending…" : "Resend code"}
          </button>
        </div>

        <Button
          type="submit"
          disabled={otp.length !== SIGNUP_OTP_LENGTH || isVerifying || isSending}
          className="mx-auto mt-5 h-10 w-full max-w-[674px] rounded-lg bg-[#3b1550] text-[12px] font-semibold text-white hover:bg-[#331147] disabled:cursor-not-allowed disabled:opacity-45 sm:mt-6"
        >
          {isVerifying ? "Verifying…" : "Verify & continue"}
        </Button>
      </form>
    </div>
  );
};

export default OtpStep;
