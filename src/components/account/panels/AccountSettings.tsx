import AccessLogs from "@/components/AccessLogs";
import RegisteredDevices from "@/components/RegisteredDevices";
import React, { useEffect, useState } from "react";
import camera from "@/assets/camera.svg";
import passwordHide from "@/assets/password-hide.svg";
import passwordShow from "@/assets/password-show.svg";
import { useAuth } from "@/hooks/useAuth";
import { useAddresses } from "@/hooks/useAddresses";
import { useAccountSettings } from "@/hooks/useAccountSettings";
import { useToast } from "@/hooks/use-toast";
import {
  PROFILE_COUNTRY_CODE_KEY,
  PROFILE_PHONE_KEY,
} from "@/constants/accountProfileMetadata";
import { validateNewPassword } from "@/utils/passwordValidation";
const inputClass =
  "w-full border border-gray-300 px-3 py-2 rounded-lg outline-none focus:border-[#3B1550] focus:ring-1 focus:ring-[#3B1550]";

const AccountSettings: React.FC = () => {
  const { toast } = useToast();
  const { user, isLoading: userLoading } = useAuth();
  const { addresses, isLoading: addressesLoading } = useAddresses();
  const { updateProfile, changePassword, isUpdatingProfile, isChangingPassword } =
    useAccountSettings();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    countryCode: "+91",
    address1: "",
    address2: "",
    country: "",
    state: "",
    city: "",
    pin: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [defaultAddressId, setDefaultAddressId] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const metadata = (user.metadata ?? []) as Array<{ key: string; value: string }>;
    const metaPhone = metadata.find((m) => m.key === PROFILE_PHONE_KEY)?.value ?? "";
    const metaCode =
      metadata.find((m) => m.key === PROFILE_COUNTRY_CODE_KEY)?.value ?? "+91";

    const defaultAddr =
      addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;

    setDefaultAddressId(defaultAddr?.id ?? null);

    setForm((prev) => ({
      ...prev,
      firstName: user.firstName ?? "",
      lastName: user.lastName ?? "",
      email: user.email ?? "",
      phone: metaPhone || defaultAddr?.formData.mobile || "",
      countryCode: metaCode || defaultAddr?.formData.countryCode || "+91",
      address1: defaultAddr?.formData.address1 ?? "",
      address2: defaultAddr?.formData.address2 ?? "",
      country: defaultAddr?.formData.country ?? "",
      state: defaultAddr?.formData.state ?? "",
      city: defaultAddr?.formData.city ?? "",
      pin: defaultAddr?.formData.pincode ?? "",
    }));
  }, [user, addresses]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Image must be 5MB or smaller.",
          variant: "destructive",
        });
        return;
      }
      setImage(URL.createObjectURL(file));
    }
  };

  const validateProfileForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!form.firstName.trim()) errors.firstName = "First name is required.";
    if (!form.lastName.trim()) errors.lastName = "Last name is required.";
    if (!form.phone.trim()) errors.phone = "Phone number is required.";
    else if (!/^\d{6,14}$/.test(form.phone.replace(/\s/g, ""))) {
      errors.phone = "Enter a valid phone number.";
    }

    const wantsPassword =
      form.currentPassword || form.newPassword || form.confirmPassword;

    if (wantsPassword) {
      if (!form.currentPassword.trim()) {
        errors.currentPassword = "Current password is required.";
      }
      if (!form.newPassword.trim()) {
        errors.newPassword = "New password is required.";
      } else {
        const pw = validateNewPassword(form.newPassword);
        if (!pw.valid) errors.newPassword = pw.errors[0];
      }
      if (form.newPassword !== form.confirmPassword) {
        errors.confirmPassword = "Passwords do not match.";
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateProfileForm()) return;

    const wantsPassword =
      form.currentPassword || form.newPassword || form.confirmPassword;

    try {
      await updateProfile({
        firstName: form.firstName,
        lastName: form.lastName,
        countryCode: form.countryCode,
        phone: form.phone,
        address: defaultAddressId
          ? {
              addressId: defaultAddressId,
              name: `${form.firstName} ${form.lastName}`.trim(),
              countryCode: form.countryCode,
              mobile: form.phone,
              address1: form.address1,
              address2: form.address2,
              country: form.country,
              state: form.state,
              city: form.city,
              pincode: form.pin,
              addressType: "home",
              isDefault: true,
            }
          : undefined,
      });

      if (wantsPassword) {
        await changePassword({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword,
          confirmPassword: form.confirmPassword,
        });
        setForm((prev) => ({
          ...prev,
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        }));
      }

      toast({
        title: "Saved",
        description: wantsPassword
          ? "Profile and password updated successfully."
          : "Your profile has been updated.",
      });
    } catch (err) {
      toast({
        title: "Could not save",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    }
  };

  const isBusy = isUpdatingProfile || isChangingPassword;
  const isLoading = userLoading || addressesLoading;

  return (
    <>
      <div className="p-6 mb-4 rounded-[16px] border border-[#E7E7E7] shadow-[0px_1px_3px_0px_rgba(0,0,0,0.15)]">
        <div className="space-y-2">
          <h2 className="text-xl font-bold text-[#111]">Personal Details</h2>
          <p className="text-gray-500 text-sm leading-relaxed max-w-2xl">
            Update your details to receive order updates, offers, and important
            notifications without interruption.
          </p>
        </div>

        {isLoading ? (
          <p className="text-sm text-gray-500 py-8 text-center">Loading your profile…</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="md:col-span-2 bg-white p-6 rounded-xl space-y-6"
            >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[14px] font-bold">First Name</label>
                  <input
                    name="firstName"
                    value={form.firstName}
                    onChange={handleChange}
                    className={inputClass}
                  />
                  {fieldErrors.firstName && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.firstName}</p>
                  )}
                </div>
                <div>
                  <label className="text-[14px] font-bold">Last Name</label>
                  <input
                    name="lastName"
                    value={form.lastName}
                    onChange={handleChange}
                    className={inputClass}
                  />
                  {fieldErrors.lastName && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.lastName}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[14px] font-bold">Email</label>
                  <input
                    name="email"
                    value={form.email}
                    readOnly
                    className={`${inputClass} bg-gray-50 cursor-not-allowed`}
                  />
                </div>
                <div>
                  <label className="text-[14px] font-bold">Phone</label>
                  <div className="flex gap-2 mt-1">
                    <select
                      name="countryCode"
                      value={form.countryCode}
                      onChange={handleChange}
                      className="border border-gray-300 px-2 py-2 rounded-lg"
                    >
                      <option value="+91">+91</option>
                      <option value="+1">+1</option>
                      <option value="+44">+44</option>
                    </select>
                    <input
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      className={inputClass}
                    />
                  </div>
                  {fieldErrors.phone && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="text-[14px] font-bold">Address Line 1</label>
                <input
                  name="address1"
                  value={form.address1}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="text-[14px] font-bold">Address Line 2</label>
                <input
                  name="address2"
                  value={form.address2}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[14px] font-bold">Country</label>
                  <input
                    name="country"
                    value={form.country}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-[14px] font-bold">State</label>
                  <input
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-[14px] font-bold">City</label>
                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-[14px] font-bold">PIN Code</label>
                  <input
                    name="pin"
                    value={form.pin}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>

              {(["currentPassword", "newPassword", "confirmPassword"] as const).map(
                (field) => {
                  const key =
                    field === "currentPassword"
                      ? "current"
                      : field === "newPassword"
                        ? "new"
                        : "confirm";
                  const isVisible = showPassword[key];

                  return (
                    <div key={field} className="relative">
                      <label className="text-[14px] font-bold block mb-1">
                        {field === "currentPassword"
                          ? "Current Password"
                          : field === "newPassword"
                            ? "New Password"
                            : "Confirm Password"}
                      </label>
                      <input
                        type={isVisible ? "text" : "password"}
                        name={field}
                        value={form[field]}
                        onChange={handleChange}
                        className={`${inputClass} pr-10`}
                        autoComplete={
                          field === "currentPassword" ? "current-password" : "new-password"
                        }
                      />
                      <span
                        onClick={() =>
                          setShowPassword((prev) => ({
                            ...prev,
                            [key]: !prev[key],
                          }))
                        }
                        className="absolute right-3 top-9 cursor-pointer select-none"
                      >
                        {isVisible ? (
                          <img src={passwordShow} alt="" />
                        ) : (
                          <img src={passwordHide} alt="" />
                        )}
                      </span>
                      {fieldErrors[field] && (
                        <p className="text-xs text-red-600 mt-1">{fieldErrors[field]}</p>
                      )}
                    </div>
                  );
                },
              )}

              <button
                type="submit"
                disabled={isBusy}
                className="bg-[#3B1550] text-white px-6 py-2 rounded-lg disabled:opacity-50"
              >
                {isBusy ? "Saving…" : "Save Changes"}
              </button>
            </form>

            <div className="bg-white p-6 rounded-xl flex flex-col items-center justify-start space-y-4">
              <h2 className="text-[16px] font-bold text-center">Upload Photo</h2>
              <label className="relative w-32 h-32 cursor-pointer">
                <div className="w-32 h-32 rounded-full overflow-hidden bg-gray-200">
                  {image ? (
                    <img src={image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400 text-sm">
                      No Image
                    </div>
                  )}
                </div>
                <div className="absolute bottom-0 right-0 p-2">
                  <img src={camera} alt="" />
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              <p className="text-xs text-gray-500 text-center">500x500 min and 5MB max</p>
            </div>
          </div>
        )}
      </div>
      <RegisteredDevices />
      <AccessLogs />
    </>
  );
};

export default AccountSettings;
