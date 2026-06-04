import { FormEvent, useEffect, useState } from "react";
import RegistrationLayout from "@/components/registration/RegistrationLayout";
import PersonalDetailsStep from "@/components/registration/PersonalDetailsStep";
import OtpStep from "@/components/registration/OtpStep";
import PasswordStep from "@/components/registration/PasswordStep";
import SuccessStep from "@/components/registration/SuccessStep";
import { PasswordData, PersonalDetails, Step } from "@/components/registration/types";
import { useRegister } from "@/hooks/useRegister";
import {
  clearSignupOtpVerification,
  isSignupOtpVerified,
  requestSignupOtp,
  verifySignupOtp,
} from "@/utils/signupOtp";
import {
  buildSignupMetadata,
  getPersonalDetailsFieldErrors,
  hasPersonalDetailsFieldErrors,
  type PersonalDetailsFieldErrors,
} from "@/utils/registrationValidation";

function maskEmail(email: string): string {
  const trimmed = email.trim();
  const [user, domain] = trimmed.split("@");
  if (!domain || !user) return trimmed;
  const prefix = user.slice(0, 2);
  return `${prefix}***@${domain}`;
}

const RegistrationPage = () => {
  const registerMutation = useRegister();
  const [step, setStep] = useState<Step>(1);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [otpSendMessage, setOtpSendMessage] = useState<string | null>(null);
  const [step1Error, setStep1Error] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<PersonalDetailsFieldErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [otpSeconds, setOtpSeconds] = useState(120);
  const [personalDetails, setPersonalDetails] = useState<PersonalDetails>({
    firstName: "",
    lastName: "",
    email: "",
    dialCode: "+1",
    mobile: "",
    addressLine1: "",
    addressLine2: "",
    country: "",
    state: "",
    city: "",
    pin: "",
  });
  const [passwordData, setPasswordData] = useState<PasswordData>({
    password: "",
    confirmPassword: "",
  });
  const [successDescription, setSuccessDescription] = useState("");
  const [successTitle, setSuccessTitle] = useState("Registration complete");
  const [successEmail, setSuccessEmail] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (step !== 2 || otpSeconds === 0) {
      return;
    }
    const timer = window.setTimeout(() => setOtpSeconds((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [otpSeconds, step]);

  const clearFieldError = (key: keyof PersonalDetails) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setStep1Error(null);
  };

  const sendOtpToEmail = async (email: string, firstName: string) => {
    setOtpSending(true);
    setOtpError(null);
    setDevOtpHint(null);
    setOtpSendMessage(null);
    clearSignupOtpVerification(email);

    try {
      const result = await requestSignupOtp(email, firstName);
      setOtpSendMessage(result.message);
      if (result.devCode) {
        setDevOtpHint(result.devCode);
      }
      setOtp("");
      setOtpSeconds(120);
      return true;
    } catch (error) {
      setOtpError(error instanceof Error ? error.message : "Could not send verification code.");
      return false;
    } finally {
      setOtpSending(false);
    }
  };

  const onPersonalDetailsSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errs = getPersonalDetailsFieldErrors(personalDetails);
    if (hasPersonalDetailsFieldErrors(errs)) {
      setFieldErrors(errs);
      setStep1Error("Please fix the errors below before continuing.");
      return;
    }
    setFieldErrors({});
    setStep1Error(null);

    const email = personalDetails.email.trim();
    const ok = await sendOtpToEmail(email, personalDetails.firstName.trim());
    if (ok) {
      setStep(2);
    }
  };

  const handleResendOtp = () => {
    void sendOtpToEmail(personalDetails.email.trim(), personalDetails.firstName.trim());
  };

  const onOtpSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setOtpError(null);
    const email = personalDetails.email.trim();

    if (!isSignupOtpVerified(email)) {
      setOtpVerifying(true);
      try {
        const ok = await verifySignupOtp(email, otp);
        if (!ok) {
          setOtpError("Invalid or expired code. Try again or resend.");
          return;
        }
      } catch (error) {
        setOtpError(error instanceof Error ? error.message : "Verification failed.");
        return;
      } finally {
        setOtpVerifying(false);
      }
    }

    setStep(3);
  };

  const onPasswordSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!passwordData.password || passwordData.password !== passwordData.confirmPassword) {
      return;
    }
    const email = personalDetails.email.trim();
    if (!email) return;

    if (!isSignupOtpVerified(email)) {
      setStep1Error("Please verify your email with the OTP before continuing.");
      setStep(2);
      return;
    }

    const metadata = [
      ...buildSignupMetadata(personalDetails),
      { key: "signup_otp_verified", value: "true" },
    ];

    registerMutation.mutate(
      {
        email,
        password: passwordData.password,
        firstName: personalDetails.firstName,
        lastName: personalDetails.lastName,
        metadata: metadata.length ? metadata : undefined,
      },
      {
        onSuccess: (result) => {
          clearSignupOtpVerification(email);
          if (result.requiresConfirmation) {
            setSuccessTitle("Almost there — confirm your account");
            setSuccessEmail(email);
            setSuccessDescription("");
          } else {
            setSuccessTitle("Registration complete");
            setSuccessEmail(undefined);
            setSuccessDescription("Your account is ready. You can sign in now.");
          }
          setStep(4);
        },
      },
    );
  };

  return (
    <RegistrationLayout step={step}>
      {step === 1 && (
        <>
          {step1Error && (
            <div className="mx-auto mb-4 max-w-[738px] rounded-md border border-red-200 bg-red-50 px-4 py-3 text-center text-[13px] text-red-800">
              {step1Error}
            </div>
          )}
          <PersonalDetailsStep
            personalDetails={personalDetails}
            setPersonalDetails={setPersonalDetails}
            onSubmit={(e) => void onPersonalDetailsSubmit(e)}
            fieldErrors={fieldErrors}
            clearFieldError={clearFieldError}
            isSubmitting={otpSending}
          />
        </>
      )}

      {step === 2 && (
        <OtpStep
          otp={otp}
          setOtp={setOtp}
          otpSeconds={otpSeconds}
          onResend={handleResendOtp}
          onSubmit={(e) => void onOtpSubmit(e)}
          emailHint={maskEmail(personalDetails.email)}
          errorMessage={otpError}
          infoMessage={otpSendMessage}
          devCodeHint={devOtpHint}
          isSending={otpSending}
          isVerifying={otpVerifying}
          isResendDisabled={otpSending || otpSeconds > 0}
        />
      )}

      {step === 3 && (
        <>
          {registerMutation.isError && (
            <div className="mx-auto mb-4 max-w-[738px] rounded-md border border-red-200 bg-red-50 px-4 py-3 text-center text-[13px] text-red-800">
              {registerMutation.error instanceof Error
                ? registerMutation.error.message
                : "Registration failed. Please try again."}
            </div>
          )}
          <PasswordStep
            passwordData={passwordData}
            setPasswordData={setPasswordData}
            showPassword={showPassword}
            setShowPassword={setShowPassword}
            showConfirmPassword={showConfirmPassword}
            setShowConfirmPassword={setShowConfirmPassword}
            onSubmit={onPasswordSubmit}
            isSubmitting={registerMutation.isPending}
          />
        </>
      )}

      {step === 4 && (
        <SuccessStep
          title={successTitle}
          description={successDescription}
          email={successEmail}
          loginButtonTo="/"
        />
      )}
    </RegistrationLayout>
  );
};

export default RegistrationPage;
