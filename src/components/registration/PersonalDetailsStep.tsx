import { FormEvent, useMemo, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { PersonalDetailsFieldErrors } from "@/utils/registrationValidation";
import {
  COUNTRY_OPTIONS,
  getCitiesForState,
  getDefaultDialCodeForCountry,
  getDialCodeOptions,
  getStatesForCountry,
} from "@/utils/addressLocationData";
import { getPostalCodeRule } from "@/utils/postalCode";
import { getMobilePlaceholder } from "@/utils/phoneUtils";
import { PersonalDetails } from "./types";

const inputBase = cn(
  "h-[42px] w-full max-w-[min(100%,327px)] rounded-[12px] border bg-white px-[15px] font-['Helvetica',Arial,sans-serif] text-[12px] text-[#111] shadow-none",
  "placeholder:text-[#9a9a9a]",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b1550]/15",
);

const inputFieldClassName = (invalid?: boolean) =>
  cn(inputBase, "border-[#E7E7E7] focus-visible:border-[#E7E7E7]", invalid && "border-red-500 focus-visible:ring-red-200/40");

const inputFieldFlexClassName = (invalid?: boolean) =>
  cn(
    "h-[42px] min-w-0 flex-1 rounded-[12px] border bg-white px-[15px] font-['Helvetica',Arial,sans-serif] text-[12px] text-[#111] shadow-none",
    "placeholder:text-[#9a9a9a]",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b1550]/15",
    invalid ? "border-red-500 focus-visible:ring-red-200/40" : "border-[#E7E7E7] focus-visible:border-[#E7E7E7]",
  );

const selectTriggerClassName = (invalid?: boolean) =>
  cn(
    "h-[42px] w-full cursor-pointer rounded-[12px] border bg-white py-0 pl-[15px] pr-10 font-['Helvetica',Arial,sans-serif] text-[12px] shadow-none",
    "appearance-none",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b1550]/15",
    invalid ? "border-red-500 focus-visible:ring-red-200/40" : "border-[#E7E7E7]",
  );

type SelectWithChevronProps = {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  invalid?: boolean;
  disabled?: boolean;
};

const SelectWithChevron = ({ value, onChange, children, invalid, disabled }: SelectWithChevronProps) => (
  <div className="relative w-full max-w-[min(100%,327px)]">
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={cn(
        selectTriggerClassName(invalid),
        value === "" ? "text-[#9a9a9a]" : "text-[#414141]",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      {children}
    </select>
    <ChevronDown
      className="pointer-events-none absolute right-[15px] top-1/2 h-4 w-4 -translate-y-1/2 text-[#414141]"
      strokeWidth={2}
      aria-hidden
    />
  </div>
);

type PersonalDetailsStepProps = {
  personalDetails: PersonalDetails;
  setPersonalDetails: React.Dispatch<React.SetStateAction<PersonalDetails>>;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  fieldErrors: PersonalDetailsFieldErrors;
  clearFieldError: (key: keyof PersonalDetails) => void;
  isSubmitting?: boolean;
};

const PersonalDetailsStep = ({
  personalDetails,
  setPersonalDetails,
  onSubmit,
  fieldErrors,
  clearFieldError,
  isSubmitting = false,
}: PersonalDetailsStepProps) => {
  const patch = (key: keyof PersonalDetails, value: string) => {
    setPersonalDetails((prev) => ({ ...prev, [key]: value }));
    clearFieldError(key);
  };

  const dialCodeOptions = useMemo(() => getDialCodeOptions(), []);
  const stateOptions = useMemo(
    () => getStatesForCountry(personalDetails.country, personalDetails.state),
    [personalDetails.country, personalDetails.state],
  );
  const cityOptions = useMemo(
    () => getCitiesForState(personalDetails.country, personalDetails.state, personalDetails.city),
    [personalDetails.country, personalDetails.state, personalDetails.city],
  );
  const postalRule = getPostalCodeRule(personalDetails.country);
  const mobilePlaceholder = getMobilePlaceholder(personalDetails.country);
  const pinMaxLength =
    personalDetails.country === "India" ? 6 : personalDetails.country === "USA" || personalDetails.country === "United States" ? 10 : 12;

  const handleCountryChange = (nextCountry: string) => {
    const dial = getDefaultDialCodeForCountry(nextCountry);
    setPersonalDetails((prev) => ({
      ...prev,
      country: nextCountry,
      state: "",
      city: "",
      dialCode: dial || prev.dialCode,
    }));
    clearFieldError("country");
    clearFieldError("state");
    clearFieldError("city");
    clearFieldError("mobile");
    clearFieldError("pin");
  };

  const handleStateChange = (nextState: string) => {
    setPersonalDetails((prev) => ({
      ...prev,
      state: nextState,
      city: "",
    }));
    clearFieldError("state");
    clearFieldError("city");
  };

  return (
    <div className="w-full max-w-[738px]">
      <div className="mb-4 min-h-[57px] w-full max-w-[738px] px-1 text-center sm:px-0">
        <h2 className="font-['Helvetica',Arial,sans-serif] text-[20px] font-bold leading-tight text-[#111111] sm:text-[24px] sm:leading-[100%]">
          Let&apos;s create your account
        </h2>
        <p className="mt-[5px] w-full max-w-[738px] text-center font-['Helvetica',Arial,sans-serif] text-[14px] font-normal leading-snug tracking-[0.01em] text-[#111111] sm:text-[16px] sm:leading-[24px]">
          Please enter the details below to create your free account
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="w-full max-w-[738px] rounded-xl border border-[#e2e2e7] bg-white px-4 py-5 shadow-sm sm:px-6 sm:py-6"
        noValidate
      >
        <div className="grid grid-cols-1 justify-items-center gap-x-6 gap-y-6 md:grid-cols-2 md:justify-items-start">
          <Field label="First Name" error={fieldErrors.firstName}>
            <Input
              placeholder="Eg: james"
              value={personalDetails.firstName}
              onChange={(event) => patch("firstName", event.target.value)}
              className={inputFieldClassName(Boolean(fieldErrors.firstName))}
              aria-invalid={Boolean(fieldErrors.firstName)}
            />
          </Field>
          <Field label="Last Name" error={fieldErrors.lastName}>
            <Input
              placeholder="Eg: anderson"
              value={personalDetails.lastName}
              onChange={(event) => patch("lastName", event.target.value)}
              className={inputFieldClassName(Boolean(fieldErrors.lastName))}
              aria-invalid={Boolean(fieldErrors.lastName)}
            />
          </Field>
          <Field label="Email" error={fieldErrors.email}>
            <Input
              type="email"
              placeholder="Eg: james123@login.com"
              value={personalDetails.email}
              onChange={(event) => patch("email", event.target.value)}
              className={inputFieldClassName(Boolean(fieldErrors.email))}
              aria-invalid={Boolean(fieldErrors.email)}
              autoComplete="email"
            />
          </Field>
          <Field label="Mobile" error={fieldErrors.mobile}>
            <div
              className={cn(
                "flex h-[42px] w-full max-w-[min(100%,327px)] items-stretch justify-between gap-2 rounded-[12px]",
                fieldErrors.mobile && "ring-2 ring-red-200",
              )}
            >
              <div className="relative h-[42px] w-[88px] shrink-0">
                <select
                  value={personalDetails.dialCode}
                  onChange={(event) => {
                    setPersonalDetails((prev) => ({ ...prev, dialCode: event.target.value }));
                    clearFieldError("mobile");
                  }}
                  className={cn(
                    "h-full w-full appearance-none rounded-[12px] border border-[#E7E7E7] bg-white py-0 pl-2 pr-6 font-['Helvetica',Arial,sans-serif] text-[12px] text-[#414141]",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b1550]/15",
                    fieldErrors.mobile && "border-red-500",
                  )}
                >
                  {dialCodeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-1.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#414141]"
                  strokeWidth={2}
                  aria-hidden
                />
              </div>
              <Input
                placeholder={mobilePlaceholder}
                value={personalDetails.mobile}
                onChange={(event) => patch("mobile", event.target.value)}
                className={inputFieldFlexClassName(Boolean(fieldErrors.mobile))}
                aria-invalid={Boolean(fieldErrors.mobile)}
                inputMode="tel"
                autoComplete="tel-national"
              />
            </div>
          </Field>
          <Field label="Address Line 1" error={fieldErrors.addressLine1}>
            <Input
              placeholder="Eg: 908 Bayfront Circle"
              value={personalDetails.addressLine1}
              onChange={(event) => patch("addressLine1", event.target.value)}
              className={inputFieldClassName(Boolean(fieldErrors.addressLine1))}
              aria-invalid={Boolean(fieldErrors.addressLine1)}
              autoComplete="address-line1"
            />
          </Field>
          <Field label="Address Line 2" error={fieldErrors.addressLine2}>
            <Input
              placeholder="Eg: Apt 4B (optional)"
              value={personalDetails.addressLine2}
              onChange={(event) => patch("addressLine2", event.target.value)}
              className={inputFieldClassName(Boolean(fieldErrors.addressLine2))}
              aria-invalid={Boolean(fieldErrors.addressLine2)}
              autoComplete="address-line2"
            />
          </Field>
          <Field label="Country" error={fieldErrors.country}>
            <SelectWithChevron
              value={personalDetails.country}
              onChange={handleCountryChange}
              invalid={Boolean(fieldErrors.country)}
            >
              <option value="">Select country</option>
              {COUNTRY_OPTIONS.map((country) => (
                <option key={country} value={country}>
                  {country}
                </option>
              ))}
            </SelectWithChevron>
          </Field>
          <Field label="State / Province" error={fieldErrors.state}>
            {stateOptions.length > 0 ? (
              <SelectWithChevron
                value={personalDetails.state}
                onChange={handleStateChange}
                invalid={Boolean(fieldErrors.state)}
                disabled={!personalDetails.country}
              >
                <option value="">
                  {personalDetails.country ? "Select state" : "Select country first"}
                </option>
                {stateOptions.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </SelectWithChevron>
            ) : (
              <Input
                placeholder={personalDetails.country ? "Enter state / province" : "Select country first"}
                value={personalDetails.state}
                onChange={(event) => handleStateChange(event.target.value)}
                className={inputFieldClassName(Boolean(fieldErrors.state))}
                aria-invalid={Boolean(fieldErrors.state)}
                disabled={!personalDetails.country}
                autoComplete="address-level1"
              />
            )}
          </Field>
          <Field label="City" error={fieldErrors.city}>
            {cityOptions.length > 0 ? (
              <SelectWithChevron
                value={personalDetails.city}
                onChange={(next) => patch("city", next)}
                invalid={Boolean(fieldErrors.city)}
                disabled={!personalDetails.state}
              >
                <option value="">
                  {personalDetails.state ? "Select city" : "Select state first"}
                </option>
                {cityOptions.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </SelectWithChevron>
            ) : (
              <Input
                placeholder={personalDetails.state ? "Enter city" : "Select state first"}
                value={personalDetails.city}
                onChange={(event) => patch("city", event.target.value)}
                className={inputFieldClassName(Boolean(fieldErrors.city))}
                aria-invalid={Boolean(fieldErrors.city)}
                disabled={!personalDetails.state}
                autoComplete="address-level2"
              />
            )}
          </Field>
          <Field label={postalRule.label} error={fieldErrors.pin}>
            <Input
              placeholder={postalRule.placeholder}
              value={personalDetails.pin}
              onChange={(event) => patch("pin", event.target.value)}
              className={inputFieldClassName(Boolean(fieldErrors.pin))}
              aria-invalid={Boolean(fieldErrors.pin)}
              autoComplete="postal-code"
              maxLength={pinMaxLength}
            />
          </Field>
        </div>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="mx-auto mt-4 flex h-[42px] w-full max-w-[674px] rounded-[16px] bg-[#3b1550] px-[30px] py-[13px] text-[14px] font-bold leading-tight text-white font-['Helvetica'] hover:bg-[#331147] sm:leading-[14px] disabled:opacity-50"
        >
          {isSubmitting ? "Sending code…" : "Continue"}
        </Button>

        <p className="mx-auto mt-[10px] w-full max-w-[674px] min-h-[24px] text-center text-[12px] font-normal leading-relaxed text-[#707076] font-['Helvetica'] sm:text-[14px] sm:leading-[24px]">
          By submitting, in agreeing to{" "}
          <button type="button" className="text-[#3B1550] underline underline-offset-0">
            T&amp;C
          </button>{" "}
          &amp;{" "}
          <button type="button" className="text-[#3B1550] underline underline-offset-0">
            Privacy policy
          </button>
        </p>
      </form>
    </div>
  );
};

type FieldProps = {
  label: string;
  children: ReactNode;
  error?: string;
};

const Field = ({ label, children, error }: FieldProps) => (
  <div className="flex w-full max-w-[327px] min-h-[63px] flex-col gap-[7px] opacity-100">
    <p className="min-h-[14px] w-full max-w-[327px] text-left font-['Helvetica',Arial,sans-serif] text-[14px] font-bold leading-[14px] tracking-normal text-[#414141] opacity-100 sm:text-justify">
      {label}
    </p>
    {children}
    {error ? (
      <p className="text-[11px] font-medium leading-snug text-red-600" role="alert">
        {error}
      </p>
    ) : null}
  </div>
);

export default PersonalDetailsStep;
