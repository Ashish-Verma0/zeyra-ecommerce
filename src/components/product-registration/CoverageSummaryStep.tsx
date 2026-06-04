import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CoverageSummaryStepProps = {
  onBack: () => void;
  onConfirm: () => void;
};

const CoverageSummaryStep = ({ onBack, onConfirm }: CoverageSummaryStepProps) => {
  return (
    <div className="w-full max-w-[1120px]">
      <div className="mb-5 px-1">
        <h2 className="font-['Helvetica',Arial,sans-serif] text-[20px] font-bold leading-tight text-[#111111] sm:text-[32px] sm:leading-[36px]">
          Coverage Summary
        </h2>
        <p className="mt-[6px] font-['Helvetica',Arial,sans-serif] text-[14px] font-normal leading-snug tracking-[0.01em] text-[#707076] sm:text-[16px] sm:leading-[24px]">
          Review coverage before completing registration
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        <div className="space-y-4">
          <SummaryCard
            title="Product Details"
            rows={[
              ["Brand", "Zeyra"],
              ["Model", "Inspiron 15 3520"],
              ["Serial Number", "SL-INS-98342"],
              ["Purchase Date", "12/10/2025"],
            ]}
          />
          <SummaryCard
            title="Coverage Details"
            rows={[
              ["Coverage Type", "Extend Warranty"],
              ["Plan Name", "Premium Care Plus"],
              ["Coverage Duration", "2 Years"],
              ["Coverage Start Date", "12/10/2026"],
              ["Coverage End Date", "12/10/2027"],
            ]}
          />
          <SummaryCard
            title="Plan Cost"
            rows={[
              ["Plan Price", "$2,999.00"],
              ["Taxes", "Included"],
              ["Total Paid", "$2,999.00"],
            ]}
          />
          <div className="rounded-xl border border-[#e2e2e7] bg-white p-4 shadow-sm sm:p-5">
            <p className="font-['Helvetica',Arial,sans-serif] text-[16px] font-bold text-[#3B1550]">Important Note</p>
            <p className="mt-3 font-['Helvetica',Arial,sans-serif] text-[14px] font-normal leading-[22px] text-[#707076]">
              Coverage is valid only after successful registration and verification. Please ensure all details are correct.
            </p>
          </div>
        </div>

        <aside className="h-fit rounded-xl border border-[#e2e2e7] bg-white p-5 shadow-sm sm:p-6">
          <CoverageList title="What's Covered" items={coveredItems} />
          <CoverageList title="What's Not Covered" items={notCoveredItems} className="mt-8" />

          <Button
            type="button"
            onClick={onConfirm}
            className="mt-8 h-[44px] w-full rounded-[16px] bg-[#3b1550] font-['Helvetica',Arial,sans-serif] text-[14px] font-bold text-white hover:bg-[#331147]"
          >
            Confirm &amp; Register
          </Button>
          <Button
            type="button"
            onClick={onBack}
            className="mt-3 h-[44px] w-full rounded-[16px] border border-[#E7E7E7] bg-[#F3EDF7] font-['Helvetica',Arial,sans-serif] text-[14px] font-bold text-[#3B1550] hover:bg-[#ebe3f0]"
          >
            Edit
          </Button>

          <p className="mx-auto mt-4 max-w-[320px] text-center font-['Helvetica',Arial,sans-serif] text-[12px] font-normal leading-[18px] text-[#707076] sm:text-[13px] sm:leading-[20px]">
            By placing the order, you agree to Zeyra{" "}
            <button type="button" className="text-[#3B1550] underline underline-offset-1">
              Terms of Use
            </button>{" "}
            &amp;{" "}
            <button type="button" className="text-[#3B1550] underline underline-offset-1">
              Privacy policy
            </button>
          </p>
        </aside>
      </div>
    </div>
  );
};

const coveredItems = [
  "Hardware defects",
  "Motherboard & processor",
  "Display & keyboard",
  "Battery replacement (limited)",
  "Free service & repairs",
] as const;

const notCoveredItems = ["Accidental or liquid damage", "Physical or cosmetic damage", "Unauthorized repairs"] as const;

const SummaryCard = ({ title, rows }: { title: string; rows: [string, string][] }) => (
  <div className="rounded-xl border border-[#e2e2e7] bg-white p-4 shadow-sm sm:p-5">
    <p className="mb-4 font-['Helvetica',Arial,sans-serif] text-[16px] font-bold text-[#3B1550]">{title}</p>
    <div className="space-y-3">
      {rows.map(([label, value]) => (
        <DottedRow key={label} label={label} value={value} />
      ))}
    </div>
  </div>
);

const DottedRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex w-full items-end gap-2">
    <span className="shrink-0 font-['Helvetica',Arial,sans-serif] text-[14px] font-normal leading-none text-[#707076]">{label}</span>
    <span
      className="min-w-[12px] flex-1 border-b border-dotted border-[#cfcfd6]"
      style={{ marginBottom: "3px" }}
      aria-hidden
    />
    <span className="shrink-0 text-right font-['Helvetica',Arial,sans-serif] text-[14px] font-normal leading-none text-[#111111]">{value}</span>
  </div>
);

const CoverageList = ({
  title,
  items,
  className,
}: {
  title: string;
  items: readonly string[];
  className?: string;
}) => (
  <div className={cn(className)}>
    <p className="font-['Helvetica',Arial,sans-serif] text-[18px] font-bold leading-tight text-[#111111] sm:text-[20px]">{title}</p>
    <ul className="mt-3 space-y-3">
      {items.map((text) => (
        <li key={text} className="flex items-start gap-3">
          <span
            className="mt-[3px] inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#E8DDF2]"
            aria-hidden
          >
            <Check className="h-[10px] w-[10px] text-white" strokeWidth={3} />
          </span>
          <span className="min-w-0 flex-1 font-['Helvetica',Arial,sans-serif] text-[14px] font-normal leading-[20px] text-[#707076]">
            {text}
          </span>
        </li>
      ))}
    </ul>
  </div>
);

export default CoverageSummaryStep;
