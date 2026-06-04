import { FormEvent, ReactNode } from "react";
import { CalendarDays, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type ProductDetailsStepProps = {
  productType: string;
  setProductType: (value: string) => void;
  onBack: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const inputClassName = cn(
  "h-[42px] w-full rounded-[12px] border border-[#E7E7E7] bg-white px-[15px] font-['Helvetica',Arial,sans-serif] text-[12px] text-[#111] shadow-none",
  "placeholder:text-[#9a9a9a]",
  "focus-visible:border-[#E7E7E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b1550]/15",
);

const ProductDetailsStep = ({ productType, setProductType, onBack, onSubmit }: ProductDetailsStepProps) => {
  return (
    <div className="w-full max-w-[738px]">
      <div className="mb-4 text-center">
        <h2 className="font-['Helvetica',Arial,sans-serif] text-[20px] font-bold leading-tight text-[#111111] sm:text-[32px] sm:leading-[36px]">
          Product Details
        </h2>
        <p className="mt-[5px] text-[14px] font-normal leading-snug tracking-[0.01em] text-[#111111] sm:text-[16px] sm:leading-[24px]">
          Review your product details
        </p>
      </div>

      <form onSubmit={onSubmit} className="mx-auto w-full max-w-[780px] rounded-xl border border-[#e2e2e7] bg-white px-4 py-5 shadow-sm sm:px-6 sm:py-6">
        <p className="mb-4 text-[16px] font-bold text-[#3B1550]">Device</p>
        <Field label="Product Type">
          <ProductTypeSelector productType={productType} setProductType={setProductType} />
        </Field>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-x-6">
          <Field label="Serial Number">
            <Input defaultValue="SL-123451-23" className={inputClassName} />
          </Field>
          <Field label="Model Number">
            <Input defaultValue="SL-368975-2256" className={inputClassName} />
          </Field>
        </div>

        <p className="mb-4 mt-6 text-[16px] font-bold text-[#3B1550]">Purchase Details</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-x-6">
          <Field label="Date of Purchase">
            <DateInput defaultValue="15/01/2026" />
          </Field>
          <Field label="Place of Purchase">
            <SelectField>
              <option value="">Select</option>
              <option value="Online">Online</option>
              <option value="Retail Store">Retail Store</option>
            </SelectField>
          </Field>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-x-6">
          <Field label="Invoice Amount">
            <div className="flex h-[42px] w-full overflow-hidden rounded-[12px] border border-[#E7E7E7] bg-white shadow-none">
              <span className="flex w-10 shrink-0 items-center justify-center border-r border-[#E7E7E7] bg-[#F5F5F7] font-['Helvetica',Arial,sans-serif] text-[12px] font-bold text-[#414141]">
                $
              </span>
              <Input
                defaultValue="500.00"
                className={cn(
                  "h-full flex-1 rounded-none border-0 px-[15px] font-['Helvetica',Arial,sans-serif] text-[12px] text-[#111] shadow-none",
                  "focus-visible:ring-0 focus-visible:ring-offset-0",
                )}
              />
            </div>
          </Field>
          <Field label="Upload Invoice">
            <label className="relative block cursor-pointer">
              <span className="pointer-events-none absolute inset-0 flex items-center px-[15px] font-['Helvetica',Arial,sans-serif] text-[12px] text-[#9a9a9a]">
                Browse Files
              </span>
              <input type="file" className="h-[42px] w-full cursor-pointer rounded-[12px] border border-[#E7E7E7] bg-white opacity-0" />
            </label>
          </Field>
        </div>

        <p className="mb-4 mt-6 text-[16px] font-bold text-[#3B1550]">Purchase Details</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-x-6">
          <Field label="Warranty Type">
            <SelectField>
              <option value="">Select</option>
              <option value="Extend Warranty">Extend Warranty</option>
              <option value="Premium Care Plus">Premium Care Plus</option>
            </SelectField>
          </Field>
          <Field label="Start Date">
            <DateInput defaultValue="15/01/2026" />
          </Field>
          <Field label="End Date">
            <DateInput defaultValue="15/01/2027" />
          </Field>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-[160px_1fr]">
          <Button type="button" onClick={onBack} variant="secondary" className="h-[42px] rounded-[16px] text-[14px] font-bold">
            Back
          </Button>
          <Button type="submit" className="h-[42px] rounded-[16px] bg-[#3b1550] text-[14px] font-bold text-white hover:bg-[#331147]">
            Next: Coverage Summary
          </Button>
        </div>
      </form>
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div>
    <p className="mb-2 text-[14px] font-bold leading-[14px] text-[#414141]">{label}</p>
    {children}
  </div>
);

export default ProductDetailsStep;

const SelectField = ({ children }: { children: ReactNode }) => (
  <div className="relative">
    <select
      defaultValue=""
      className={cn(
        inputClassName,
        "cursor-pointer appearance-none pr-10 text-[#414141]",
      )}
    >
      {children}
    </select>
    <ChevronDown className="pointer-events-none absolute right-[15px] top-1/2 h-4 w-4 -translate-y-1/2 text-[#414141]" strokeWidth={2} />
  </div>
);

const DateInput = ({ defaultValue }: { defaultValue: string }) => (
  <div className="relative">
    <Input defaultValue={defaultValue} className={cn(inputClassName, "pr-10")} />
    <CalendarDays
      className="pointer-events-none absolute right-[15px] top-1/2 h-4 w-4 -translate-y-1/2 text-[#414141]"
      strokeWidth={2}
      aria-hidden
    />
  </div>
);

const ProductTypeSelector = ({
  productType,
  setProductType,
}: {
  productType: string;
  setProductType: (value: string) => void;
}) => {
  const options = ["Smart Locks", "Laptops", "POS"] as const;

  return (
    <div className="flex h-[42px] w-full overflow-hidden rounded-[12px] border border-[#E7E7E7] bg-white">
      {options.map((item, index) => (
        <button
          key={item}
          type="button"
          onClick={() => setProductType(item)}
          className={cn(
            "flex min-w-0 flex-1 items-center justify-center gap-2 px-2 font-['Helvetica',Arial,sans-serif] text-[12px] font-normal leading-none transition-colors",
            productType === item ? "text-[#3B1550]" : "text-[#9a9a9a]",
            index > 0 ? "border-l border-[#E7E7E7]" : "",
          )}
        >
          <span
            className={cn(
              "relative inline-flex h-[10px] w-[10px] shrink-0 items-center justify-center rounded-full border",
              productType === item ? "border-[#3B1550]" : "border-[#c8c8cf]",
            )}
          >
            {productType === item && <span className="h-1.5 w-1.5 rounded-full bg-[#3B1550]" />}
          </span>
          <span className="truncate">{item}</span>
        </button>
      ))}
    </div>
  );
};

