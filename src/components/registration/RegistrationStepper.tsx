import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { Step } from "./types";

type RegistrationStepperProps = {
  step: Step;
  inHeader?: boolean;
};

const stepState = [
  { id: 1, title: "Personal Details" },
  { id: 2, title: "Create Password" },
  { id: 3, title: "Confirmation" },
] as const;

/** 18×18 icons — flex-aligned with label (no absolute offset so text + icon stay vertically centered) */
const StepIndicator = ({ state }: { state: "done" | "active" | "pending" }) => {
  if (state === "pending") {
    return (
      <span
        className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#C8C8CF] bg-white"
        aria-hidden
      />
    );
  }
  return (
    <span
      className={cn(
        "inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full",
        state === "done" ? "bg-[#008069]" : "bg-[#3B1550]",
      )}
      aria-hidden
    >
      <Check className="h-[10px] w-[10px] text-white" strokeWidth={3} />
    </span>
  );
};

const RegistrationStepper = ({ step, inHeader = false }: RegistrationStepperProps) => {
  // OTP screen is part of Personal Details stage in header timeline.
  const headerStep: 1 | 2 | 3 = step === 1 || step === 2 ? 1 : step === 3 ? 2 : 3;

  return (
    <div
      className={
        inHeader
          ? "flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-2 sm:gap-x-3 sm:gap-y-0 md:gap-x-4"
          : "mb-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 sm:gap-x-4"
      }
    >
      {stepState.map((item, index) => {
        const isDone = headerStep > item.id;
        const isActive = headerStep === item.id;
        const iconState = isDone ? "done" : isActive ? "active" : "pending";

        return (
          <div key={item.id} className="flex max-w-full items-center gap-1.5 sm:gap-2">
            <StepIndicator state={iconState} />
            <span
              className={cn(
                "inline-flex min-h-[18px] min-w-[103px] max-w-[180px] items-center justify-center text-center font-['Helvetica',Arial,sans-serif] text-[14px] font-bold leading-[14px] tracking-[-0.03em] opacity-100",
                "max-w-[min(100%,180px)] sm:max-w-[180px]",
                isDone || isActive ? "text-[#111111]" : "text-[#9a9aa0]",
              )}
              title={item.title}
            >
              {item.title}
            </span>
            {index < stepState.length - 1 && (
              <div className="ml-1 hidden h-px w-4 bg-[#dbdbe1] sm:ml-2 sm:block sm:w-6" aria-hidden />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default RegistrationStepper;
