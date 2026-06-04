import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { detectAddressFromCurrentLocation } from "@/utils/geolocationAddress";
import {
  COUNTRY_OPTIONS,
  getCitiesForState,
  getDefaultDialCodeForCountry,
  getDialCodeOptions,
  getCountryIsoFromName,
  getStatesForCountry,
  resolveOptionValue,
} from "@/utils/addressLocationData";
import { lookupPostalCode } from "@/utils/postalLookup";
import { getPostalCodeRule, validatePostalCode } from "@/utils/postalCode";
import { formatPhoneE164, getMobilePlaceholder } from "@/utils/phoneUtils";
import { buildAddressFormHydrationKey } from "@/utils/addressFormHydration";

export interface AddressFormData {
  name: string;
  countryCode: string;
  mobile: string;
  address1: string;
  address2?: string;
  country: string;
  state: string;
  city: string;
  pincode: string;
  addressType: "home" | "office" | "others";
  isDefault: boolean;
}

interface Props {
  onSubmit: (data: AddressFormData) => void;
  onClose?: () => void;
  initialData?: Partial<AddressFormData>;
  isSubmitting?: boolean;
}

const defaultFormValues: AddressFormData = {
  name: "",
  countryCode: "+91",
  mobile: "",
  address1: "",
  address2: "",
  country: "",
  state: "",
  city: "",
  pincode: "",
  addressType: "home",
  isDefault: false,
};

const AddNewAddress: React.FC<Props> = ({ onSubmit, onClose, initialData, isSubmitting }) => {
  const [lookupLoading, setLookupLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const isHydratingRef = useRef(false);

  const hydrationKey = useMemo(
    () => buildAddressFormHydrationKey(initialData),
    [initialData],
  );

  const formValues = useMemo((): AddressFormData => {
    const merged: AddressFormData = {
      ...defaultFormValues,
      ...(initialData ?? {}),
    };
    const country = merged.country ?? "";
    const stateOptions = getStatesForCountry(country, merged.state);
    const state = resolveOptionValue(stateOptions, merged.state);
    const cityOptions = getCitiesForState(country, state, merged.city);
    const city = resolveOptionValue(cityOptions, merged.city);
    return { ...merged, state, city };
  }, [hydrationKey]);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<AddressFormData>({
    defaultValues: formValues,
  });

  useLayoutEffect(() => {
    isHydratingRef.current = true;
    reset(formValues);
    let innerFrame = 0;
    const outerFrame = requestAnimationFrame(() => {
      innerFrame = requestAnimationFrame(() => {
        isHydratingRef.current = false;
      });
    });
    return () => {
      cancelAnimationFrame(outerFrame);
      if (innerFrame) cancelAnimationFrame(innerFrame);
    };
  }, [hydrationKey, formValues, reset]);

  /** New address only: auto-fill city/state from pincode. Preserve saved values on edit. */
  useEffect(() => {
    if (initialData?.city?.trim() && initialData?.state?.trim()) return;

    const country = initialData?.country?.trim();
    const pincode = initialData?.pincode?.trim();
    if (!country || !pincode) return;

    let cancelled = false;
    void (async () => {
      try {
        const result = await lookupPostalCode(country, pincode);
        if (cancelled || !result) return;
        if (result.state) {
          setValue("state", result.state, { shouldValidate: true });
        }
        if (result.city) {
          setValue("city", result.city, { shouldValidate: true });
        }
      } catch {
        /* lookup optional */
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialData?.country, initialData?.pincode, initialData?.city, initialData?.state, setValue]);

  const selectedCountry = watch("country") || "";
  const selectedState = watch("state") ?? "";
  const selectedCity = watch("city") ?? "";
  const selectedPincode = watch("pincode") ?? "";
  const selectedDialCode = watch("countryCode") || "+91";
  const postalRule = getPostalCodeRule(selectedCountry);

  const dialCodeOptions = getDialCodeOptions();
  const stateOptions = getStatesForCountry(selectedCountry, selectedState);
  const mobilePlaceholder = getMobilePlaceholder(selectedCountry);

  const handlePostalLookup = async () => {
    if (!selectedCountry || !selectedPincode.trim()) return;

    setLookupLoading(true);
    try {
      const result = await lookupPostalCode(selectedCountry, selectedPincode);
      if (result?.state) setValue("state", result.state, { shouldValidate: true });
      if (result?.city) setValue("city", result.city, { shouldValidate: true });
    } finally {
      setLookupLoading(false);
    }
  };

  const handleDetectLocation = async () => {
    setLocationMessage(null);
    setLocationLoading(true);
    try {
      const detected = await detectAddressFromCurrentLocation();
      setValue("country", detected.country, { shouldValidate: true });
      setValue("countryCode", detected.countryCode, { shouldValidate: true });
      setValue("state", detected.state, { shouldValidate: true });
      setValue("city", detected.city, { shouldValidate: true });
      setValue("pincode", detected.pincode, { shouldValidate: true });
      if (detected.address1) {
        setValue("address1", detected.address1, { shouldValidate: true });
      }
      if (detected.address2) {
        setValue("address2", detected.address2);
      }
      setLocationMessage("Location detected — please review and edit if needed.");
    } catch (error) {
      setLocationMessage(
        error instanceof Error ? error.message : "Could not detect your location.",
      );
    } finally {
      setLocationLoading(false);
    }
  };

  const submit = (data: AddressFormData) => {
    // Parent closes the dialog only after async save completes (avoids race).
    onSubmit(data);
    if (!initialData) reset(defaultFormValues);
  };

  const inputClass = (error?: boolean) =>
    `w-full border border-[#E7E7E7] h-[42px] text-[14px] text-[#929292] rounded-lg px-3 py-2 outline-none focus:ring-2 ${
      error ? "border border-[#E7E7E7]" : "focus:ring-[#E7E7E7]"
    }`;

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div className="rounded-lg border border-[#E8E4EE] bg-[#FAF8FC] p-3 sm:p-4">
        <button
          type="button"
          onClick={() => void handleDetectLocation()}
          disabled={locationLoading || isSubmitting}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#4B1668] text-[#4B1668] text-[13px] font-semibold hover:bg-[#F3EDF7] disabled:opacity-50"
        >
          <MapPin className="w-4 h-4 shrink-0" />
          {locationLoading ? "Detecting location..." : "Use my current location"}
        </button>
        {locationMessage && (
          <p
            className={`text-[12px] mt-2 ${
              locationMessage.startsWith("Location detected")
                ? "text-[#166534]"
                : "text-[#B91C1C]"
            }`}
          >
            {locationMessage}
          </p>
        )}
        <p className="text-[11px] text-[#888] mt-2">
          Browser will ask for location permission. Country, state, city, pincode and street will
          auto-fill when available.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-[14px] font-bold">Full Name</label>
          <input
            {...register("name", { required: "Name is required" })}
            placeholder="Eg: james anderson"
            className={inputClass(!!errors.name)}
          />
          {errors.name && <p className="text-[#3B1550] pt-2 text-xs">{errors.name.message}</p>}
        </div>

        <div className="flex gap-2">
          <div className="w-[80px]">
            <label className="text-[14px] font-bold">Mobile</label>
            <select {...register("countryCode")} className={inputClass()}>
              {dialCodeOptions.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.value}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1 mt-6">
            <input
              {...register("mobile", {
                required: "Mobile number is required",
                validate: (value) => {
                  try {
                    formatPhoneE164(
                      selectedDialCode,
                      value,
                      getCountryIsoFromName(selectedCountry),
                    );
                    return true;
                  } catch (error) {
                    return error instanceof Error ? error.message : "Invalid phone number";
                  }
                },
              })}
              placeholder={mobilePlaceholder}
              className={inputClass(!!errors.mobile)}
            />
            {errors.mobile && (
              <p className="text-[#3B1550] pt-2 text-xs">{errors.mobile.message}</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-[14px] font-bold">Address Line 1</label>
          <input
            {...register("address1", { required: "Address Line 1 is required" })}
            placeholder="Eg: 908 Bayfront Circle"
            className={inputClass(!!errors.address1)}
          />
          {errors.address1 && (
            <p className="text-[#3B1550] pt-2 text-xs">{errors.address1.message}</p>
          )}
        </div>
        <div>
          <label className="text-[14px] font-bold">Address Line 2</label>
          <input
            {...register("address2")}
            placeholder="Eg: Apt 4B"
            className={inputClass()}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-[14px] font-bold">Country</label>
          <Controller
            name="country"
            control={control}
            rules={{ required: "Country is required" }}
            render={({ field }) => (
              <select
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={field.value ?? ""}
                onChange={(e) => {
                  const nextCountry = e.target.value;
                  field.onChange(nextCountry);
                  if (isHydratingRef.current) return;
                  setValue("state", "");
                  setValue("city", "");
                  const dial = getDefaultDialCodeForCountry(nextCountry);
                  if (dial) setValue("countryCode", dial);
                }}
                className={inputClass(!!errors.country)}
              >
                <option value="">Select Country</option>
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            )}
          />
          {errors.country && (
            <p className="text-[#3B1550] pt-2 text-xs">{errors.country.message}</p>
          )}
        </div>

        <div>
          <label className="text-[14px] font-bold">State</label>
          <Controller
            name="state"
            control={control}
            rules={{ required: "State is required" }}
            render={({ field }) => (
              <select
                name={field.name}
                ref={field.ref}
                onBlur={field.onBlur}
                value={resolveOptionValue(stateOptions, field.value ?? "")}
                onChange={(e) => {
                  const next = e.target.value;
                  field.onChange(next);
                  if (!isHydratingRef.current && next !== field.value) {
                    setValue("city", "");
                  }
                }}
                className={inputClass(!!errors.state)}
                disabled={!selectedCountry}
              >
                <option value="">Select State</option>
                {stateOptions.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            )}
          />
          {errors.state && <p className="text-[#3B1550] pt-2 text-xs">{errors.state.message}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-[14px] font-bold">City</label>
          <Controller
            name="city"
            control={control}
            rules={{ required: "City is required" }}
            render={({ field }) => {
              const rawCity = field.value ?? "";
              const options = getCitiesForState(selectedCountry, selectedState, rawCity);
              const cityValue = resolveOptionValue(options, rawCity);
              const showCitySelect = Boolean(selectedState) && options.length > 0;

              if (showCitySelect) {
                return (
                  <select
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={cityValue}
                    onChange={(e) => field.onChange(e.target.value)}
                    className={inputClass(!!errors.city)}
                    disabled={!selectedState}
                  >
                    <option value="">Select City</option>
                    {options.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                );
              }

              return (
                <input
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={rawCity}
                  onChange={(e) => field.onChange(e.target.value)}
                  placeholder="Enter city name"
                  className={inputClass(!!errors.city)}
                  disabled={!selectedState}
                />
              );
            }}
          />
          {errors.city && <p className="text-[#3B1550] pt-2 text-xs">{errors.city.message}</p>}
        </div>

        <div>
          <label className="text-sm font-medium">{postalRule.label}</label>
          <div className="flex gap-2">
            <input
              {...register("pincode", {
                required: `${postalRule.label} is required`,
                validate: (value) => validatePostalCode(selectedCountry, value),
                onBlur: () => void handlePostalLookup(),
              })}
              placeholder={postalRule.placeholder}
              className={inputClass(!!errors.pincode)}
            />
            <button
              type="button"
              onClick={() => void handlePostalLookup()}
              disabled={lookupLoading || !selectedCountry || !selectedPincode.trim()}
              className="shrink-0 px-3 text-[12px] font-semibold text-[#4B1668] border border-[#4B1668] rounded-lg disabled:opacity-40"
            >
              {lookupLoading ? "..." : "Find"}
            </button>
          </div>
          {errors.pincode && (
            <p className="text-[#3B1550] pt-2 text-xs">{errors.pincode.message}</p>
          )}
          <p className="text-[11px] text-[#888] mt-1">
            Enter {postalRule.label.toLowerCase()} and tap Find to auto-fill city & state
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="font-bold text-[14px]">Address Type</label>
          <div className="flex gap-4 mt-2 flex-wrap">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                value="home"
                {...register("addressType", { required: "Select address type" })}
              />
              Home
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" value="office" {...register("addressType")} />
              Office
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" value="others" {...register("addressType")} />
              Others
            </label>
          </div>
          {errors.addressType && (
            <p className="text-[#3B1550] pt-2 text-xs">{errors.addressType.message}</p>
          )}
        </div>

        <div className="flex items-end">
          <label className="flex items-center gap-2">
            <Controller
              name="isDefault"
              control={control}
              render={({ field: { value, onChange, ...field } }) => (
                <input
                  type="checkbox"
                  {...field}
                  checked={Boolean(value)}
                  onChange={(e) => onChange(e.target.checked)}
                />
              )}
            />
            Set as default address
          </label>
        </div>
      </div>

      <div className="flex justify-between items-center pt-2">
        <button
          type="button"
          onClick={() => onClose?.()}
          className="w-[86px] h-[40px] bg-[#EBE8EE] font-bold text-[14px] border rounded-lg py-2"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-[133px] h-[40px] bg-[#3B1550] font-bold text-[14px] text-white rounded-lg py-2 hover:bg-[#2e1040] disabled:opacity-50"
        >
          {isSubmitting ? "Saving..." : "Save Address"}
        </button>
      </div>
    </form>
  );
};

export default AddNewAddress;
