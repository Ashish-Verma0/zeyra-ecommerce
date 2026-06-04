import { FormEvent, useMemo } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PasswordData } from "./types";

/** Figma: Helvetica 14 / 100% line-height, #111; optional 145×16 frame for short first line */
const passwordRuleItemClass = cn(
  "min-h-[16px] font-['Helvetica',Arial,sans-serif] text-[14px] font-normal leading-[100%] tracking-normal text-[#111111] opacity-100",
);

/** Figma field grp: 327×42, px 15, radius 12, border #E7E7E7; single border on wrapper (inner input borderless) */
const passwordFieldGroupClass = cn(
  "box-border flex h-[42px] w-full max-w-[327px] items-center justify-between gap-2 rounded-[12px] border border-solid border-[#E7E7E7] bg-white px-[15px] opacity-100",
  "focus-within:outline-none focus-within:ring-2 focus-within:ring-inset focus-within:ring-[#3b1550]/15 focus-within:ring-offset-0",
);

/** Override shadcn Input defaults so no double border / inner rounded box */
const passwordFieldInputClass = cn(
  "h-full min-h-0 min-w-0 flex-1 rounded-none border-0 !border-0 bg-transparent p-0 font-['Helvetica',Arial,sans-serif] text-[12px] text-[#111] shadow-none outline-none md:text-[12px]",
  "ring-0 ring-offset-0 focus-visible:ring-0 focus-visible:ring-offset-0",
  "placeholder:text-[#9a9a9a]",
);

type PasswordStepProps = {
  passwordData: PasswordData;
  setPasswordData: React.Dispatch<React.SetStateAction<PasswordData>>;
  showPassword: boolean;
  setShowPassword: React.Dispatch<React.SetStateAction<boolean>>;
  showConfirmPassword: boolean;
  setShowConfirmPassword: React.Dispatch<React.SetStateAction<boolean>>;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  title?: string;
  description?: string;
  buttonLabel?: string;
  isSubmitting?: boolean;
};

const PasswordStep = ({
  passwordData,
  setPasswordData,
  showPassword,
  setShowPassword,
  showConfirmPassword,
  setShowConfirmPassword,
  onSubmit,
  title = "Create your password",
  description = "Your identity has been successfully verified. You may now create your password to securely access your account.",
  buttonLabel = "Save & Continue",
  isSubmitting = false,
}: PasswordStepProps) => {
  const canContinue = useMemo(
    () => Boolean(passwordData.password) && passwordData.password === passwordData.confirmPassword,
    [passwordData],
  );

  return (
    <div className="mx-auto box-border flex w-full max-w-[738px] flex-col gap-8 pt-6 opacity-100">
      <div className="w-full max-w-[738px] px-1 text-center sm:mx-auto sm:px-0">
        <h2 className="font-['Helvetica',Arial,sans-serif] text-[20px] font-bold leading-tight text-[#111111] sm:text-[24px] sm:leading-[100%]">
          {title}
        </h2>
        <p className="mx-auto mt-2 max-w-[440px] text-center font-['Helvetica',Arial,sans-serif] text-[14px] font-normal leading-snug tracking-[0.01em] text-[#111111] sm:min-h-[48px] sm:text-[16px] sm:leading-6">
          {description}
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="mx-auto flex w-full max-w-[738px] flex-col gap-4 rounded-2xl border border-solid border-[#E7E7E7] bg-white p-6 opacity-100 sm:gap-5 sm:p-8"
      >
        <div className="grid grid-cols-1 justify-items-center gap-x-6 gap-y-6 md:grid-cols-2 md:justify-items-start">
          <div className="flex w-full max-w-[327px] flex-col gap-[7px]">
            <p
              className={cn(
                "h-[14px] max-w-[106px] font-['Helvetica',Arial,sans-serif] text-[14px] font-bold leading-[14px] tracking-normal text-[#414141] opacity-100 text-justify",
              )}
            >
              Enter Password
            </p>
            <PasswordInput
              type={showPassword ? "text" : "password"}
              value={passwordData.password}
              placeholder="Enter Password"
              onChange={(value) => setPasswordData((prev) => ({ ...prev, password: value }))}
              onToggle={() => setShowPassword((prev) => !prev)}
              visible={showPassword}
            />
          </div>
          <div className="flex w-full max-w-[327px] flex-col gap-[7px]">
            <p
              className={cn(
                "h-[14px] max-w-[124px] font-['Helvetica',Arial,sans-serif] text-[14px] font-bold leading-[14px] tracking-normal text-[#414141] opacity-100 text-justify",
              )}
            >
              Confirm Password
            </p>
            <PasswordInput
              type={showConfirmPassword ? "text" : "password"}
              value={passwordData.confirmPassword}
              placeholder="Confirm Password"
              onChange={(value) => setPasswordData((prev) => ({ ...prev, confirmPassword: value }))}
              onToggle={() => setShowConfirmPassword((prev) => !prev)}
              visible={showConfirmPassword}
            />
          </div>
        </div>

        <div className="box-border w-full max-w-[674px] min-h-[142px] rounded-[8px] border border-solid border-[#0D66D04D] bg-[#0D66D01A] p-4 opacity-100">
          <ul className="list-disc space-y-[10px] pl-5 text-left marker:text-[#111111]">
            <li className={cn(passwordRuleItemClass, "max-w-[145px]")}>Be at 6 characters long</li>
            <li className={passwordRuleItemClass}>Contain one or more numbers.</li>
            <li className={passwordRuleItemClass}>
              Include at least one of the following special characters: ! # $ % ^ &amp; * ( ) _ +
            </li>
            <li className={passwordRuleItemClass}>Password must contain uppercase letters</li>
          </ul>
        </div>

        <Button
          type="submit"
          disabled={!canContinue || isSubmitting}
          className="mx-auto flex h-[42px] w-full max-w-[674px] rounded-[16px] bg-[#3b1550] px-[30px] text-[14px] font-bold leading-tight text-white font-['Helvetica',Arial,sans-serif] hover:bg-[#331147] disabled:opacity-60"
        >
          {isSubmitting ? "Please wait…" : buttonLabel}
        </Button>
      </form>
    </div>
  );
};

type PasswordInputProps = {
  type: "text" | "password";
  value: string;
  placeholder: string;
  visible: boolean;
  onChange: (value: string) => void;
  onToggle: () => void;
};

const PasswordInput = ({ type, value, placeholder, visible, onChange, onToggle }: PasswordInputProps) => {
  return (
    <div className={passwordFieldGroupClass}>
      <Input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={passwordFieldInputClass}
      />
      <button
        type="button"
        className="inline-flex size-6 shrink-0 items-center justify-center text-[#66666c] opacity-100 hover:text-[#414141]"
        onClick={onToggle}
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <Eye className="size-6" strokeWidth={1.5} /> : <EyeOff className="size-6" strokeWidth={1.5} />}
      </button>
    </div>
  );
};

export default PasswordStep;
