import { FormEvent } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type ForgotPasswordStepProps = {
  email: string;
  setEmail: React.Dispatch<React.SetStateAction<string>>;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  isSubmitting?: boolean;
};

const emailInputClassName = cn(
  "h-[42px] w-full max-w-[327px] rounded-[12px] border border-[#E7E7E7] bg-white pl-[15px] pr-10 font-['Helvetica',Arial,sans-serif] text-[12px] text-[#111] shadow-none",
  "placeholder:text-[#9a9a9a]",
  "focus-visible:border-[#E7E7E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b1550]/15",
);

const ForgotPasswordStep = ({ email, setEmail, onSubmit, isSubmitting = false }: ForgotPasswordStepProps) => {
  const canContinue = Boolean(email.trim()) && !isSubmitting;

  return (
    <div className="mx-auto box-border flex w-full max-w-[738px] flex-col gap-8 pt-6 opacity-100">
      <div className="w-full max-w-[738px] px-1 text-center sm:mx-auto sm:px-0">
        <h2 className="font-['Helvetica',Arial,sans-serif] text-[20px] font-bold leading-tight text-[#111111] sm:text-[36px] sm:leading-[100%]">
          Forgot password
        </h2>
        <p className="mx-auto mt-2 max-w-[440px] text-center font-['Helvetica',Arial,sans-serif] text-[14px] font-normal leading-snug tracking-[0.01em] text-[#111111] sm:min-h-[48px] sm:text-[16px] sm:leading-6">
          Enter your email and we&apos;ll send you a secure link to reset your password.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="mx-auto flex w-full max-w-[738px] flex-col gap-4 rounded-2xl border border-solid border-[#E7E7E7] bg-white p-6 opacity-100 sm:gap-5 sm:p-8"
      >
        <div className="mx-auto flex w-full max-w-[327px] flex-col gap-[7px]">
          <p className="h-[14px] w-full font-['Helvetica',Arial,sans-serif] text-[14px] font-bold leading-[14px] tracking-normal text-[#414141] opacity-100 text-left">
            Email
          </p>
          <div className="relative w-full max-w-[327px]">
            <Input
              type="email"
              value={email}
              placeholder="james123@helixbeat.com"
              onChange={(event) => setEmail(event.target.value)}
              className={emailInputClassName}
            />
            <Mail className="pointer-events-none absolute right-[15px] top-1/2 size-4 -translate-y-1/2 text-[#414141]" />
          </div>
        </div>

        <Button
          type="submit"
          disabled={!canContinue}
          className="mx-auto h-[42px] w-full max-w-[674px] rounded-[16px] bg-[#3b1550] px-[30px] text-[14px] font-bold leading-tight text-white font-['Helvetica',Arial,sans-serif] hover:bg-[#331147] disabled:opacity-60"
        >
          {isSubmitting ? "Sending…" : "Continue"}
        </Button>
      </form>
    </div>
  );
};

export default ForgotPasswordStep;
