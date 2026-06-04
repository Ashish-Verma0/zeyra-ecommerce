import { FormEvent, ReactNode } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type StartRegistrationStepProps = {
  productType: string;
  orderId: string;
  serialNumber: string;
  deviceName: string;
  setProductType: (value: string) => void;
  setOrderId: (value: string) => void;
  setSerialNumber: (value: string) => void;
  setDeviceName: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

const inputClassName = cn(
  "h-[42px] w-full rounded-[12px] border border-[#E7E7E7] bg-white px-[15px] font-['Helvetica',Arial,sans-serif] text-[12px] text-[#111] shadow-none",
  "placeholder:text-[#9a9a9a]",
  "focus-visible:border-[#E7E7E7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b1550]/15",
);

const StartRegistrationStep = ({
  productType,
  orderId,
  serialNumber,
  deviceName,
  setProductType,
  setOrderId,
  setSerialNumber,
  setDeviceName,
  onSubmit,
}: StartRegistrationStepProps) => {
  return (
    <div className="w-full max-w-[738px]">
      <div className="mb-4 text-center">
        <h2 className="font-['Helvetica',Arial,sans-serif] text-[20px] font-bold leading-tight text-[#111111] sm:text-[32px] sm:leading-[36px]">
          Start Registration
        </h2>
        <p className="mt-[5px] text-[14px] font-normal leading-snug tracking-[0.01em] text-[#111111] sm:text-[16px] sm:leading-[24px]">
          Select your product type and serial number
        </p>
      </div>

      <form onSubmit={onSubmit} className="mx-auto w-full max-w-[780px] rounded-xl border border-[#e2e2e7] bg-white px-4 py-5 shadow-sm sm:px-6 sm:py-6">
        <Field label="Product Type">
          <ProductTypeSelector productType={productType} setProductType={setProductType} />
        </Field>

        <Field label="Order ID">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a9a9a]" />
            <Input
              value={orderId}
              onChange={(event) => setOrderId(event.target.value)}
              placeholder="Search by order ID"
              className={cn(inputClassName, "pl-9")}
            />
          </div>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Serial Number">
            <Input
              value={serialNumber}
              onChange={(event) => setSerialNumber(event.target.value)}
              placeholder="Eg: SL-123451-23"
              className={inputClassName}
            />
          </Field>
          <Field label="Device Name">
            <Input
              value={deviceName}
              onChange={(event) => setDeviceName(event.target.value)}
              placeholder="Eg: anderson"
              className={inputClassName}
            />
          </Field>
        </div>

        <Button type="submit" className="mt-5 h-[42px] w-full rounded-[16px] bg-[#3b1550] text-[14px] font-bold text-white hover:bg-[#331147]">
          Continue
        </Button>
        <p className="mt-[10px] text-center text-[12px] font-normal leading-relaxed text-[#707076] sm:text-[14px] sm:leading-[24px]">
          By submitting, in agreeing to{" "}
          <button type="button" className="text-[#3B1550] underline">
            T&amp;C
          </button>{" "}
          &amp;{" "}
          <button type="button" className="text-[#3B1550] underline">
            Privacy policy
          </button>
        </p>
      </form>
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="mb-4">
    <p className="mb-2 text-[14px] font-bold leading-[14px] text-[#414141]">{label}</p>
    {children}
  </div>
);

export default StartRegistrationStep;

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

