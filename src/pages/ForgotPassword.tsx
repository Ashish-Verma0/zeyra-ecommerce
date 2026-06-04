import { FormEvent, useState } from "react";
import { Step } from "@/components/registration/types";
import ForgotPasswordLayout from "@/components/forgot-password/ForgotPasswordLayout";
import ForgotPasswordStep from "@/components/forgot-password/ForgotPasswordStep";
import ForgotPasswordSuccessStep from "@/components/forgot-password/ForgotPasswordSuccessStep";
import { useRequestPasswordReset } from "@/hooks/useRequestPasswordReset";

const ForgotPassword = () => {
  const [step, setStep] = useState<Step>(1);
  const [email, setEmail] = useState("");
  const requestResetMutation = useRequestPasswordReset();

  const onForgotSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!email.trim()) {
      return;
    }
    requestResetMutation.mutate(email.trim(), {
      onSuccess: () => setStep(4),
    });
  };

  return (
    <ForgotPasswordLayout step={step}>
      {step === 1 && (
        <>
          {requestResetMutation.isError && (
            <div className="mx-auto mb-4 max-w-[738px] rounded-md border border-red-200 bg-red-50 px-4 py-3 text-center text-[13px] text-red-800">
              {requestResetMutation.error instanceof Error
                ? requestResetMutation.error.message
                : "Something went wrong. Please try again."}
            </div>
          )}
          <ForgotPasswordStep
            email={email}
            setEmail={setEmail}
            onSubmit={onForgotSubmit}
            isSubmitting={requestResetMutation.isPending}
          />
        </>
      )}

      {step === 4 && <ForgotPasswordSuccessStep />}
    </ForgotPasswordLayout>
  );
};

export default ForgotPassword;
