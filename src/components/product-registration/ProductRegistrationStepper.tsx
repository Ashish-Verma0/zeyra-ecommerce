import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProductRegistrationStep } from "./types";

type ProductRegistrationStepperProps = {
  step: ProductRegistrationStep;
  inHeader?: boolean;
};

const stepState = [
  { id: 1, title: "Start Registration" },
  { id: 2, title: "Product Details" },
  { id: 3, title: "Coverage Summary" },
  { id: 4, title: "Confirmation" },
] as const;

const StepIndicator = ({ state, stepNumber }: { state: "done" | "active" | "pending"; stepNumber: number }) => {
  if (state === "pending") {
    return (
      <span
        className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#C8C8CF] bg-white"
        aria-hidden
      />
    );
  }

  if (state === "active") {
    return (
      <span
        className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#3B1550] font-['Helvetica',Arial,sans-serif] text-[10px] font-bold leading-none text-white"
        aria-hidden
      >
        {stepNumber}
      </span>
    );
  }

  return (
    <span className="inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#008069]" aria-hidden>
      <Check className="h-[10px] w-[10px] text-white" strokeWidth={3} />
    </span>
  );
};

const ProductRegistrationStepper = ({ step, inHeader = false }: ProductRegistrationStepperProps) => {
  return (
    <div
      className={
        inHeader
          ? "flex min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-2 sm:gap-x-3 sm:gap-y-0 md:gap-x-4"
          : "mb-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 sm:gap-x-4"
      }
    >
      {stepState.map((item, index) => {
        const isDone = step > item.id;
        const isActive = step === item.id;
        const iconState = isDone ? "done" : isActive ? "active" : "pending";

        return (
          <div key={item.id} className="flex max-w-full items-center gap-1.5 sm:gap-2">
            <StepIndicator state={iconState} stepNumber={item.id} />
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

export default ProductRegistrationStepper;

