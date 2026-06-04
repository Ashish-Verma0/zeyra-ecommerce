import { useMutation, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS, GRAPHQL_QUERIES } from "@/api/apiRoutes";
import {
  PROFILE_COUNTRY_CODE_KEY,
  PROFILE_PHONE_KEY,
} from "@/constants/accountProfileMetadata";
import { addressesQueryKey } from "@/hooks/useAddresses";
import { validateNewPassword } from "@/utils/passwordValidation";
import { recordPasswordChangeAccessLog } from "@/utils/securityMetadata";
import { securitySessionsQueryKey } from "@/hooks/useSecuritySessions";
import { formDataToSaleorAddress } from "@/utils/addressMapper";
import type { AddressFormData } from "@/components/AddNewAddress";

export type AccountProfileInput = {
  firstName: string;
  lastName: string;
  countryCode: string;
  phone: string;
  address?: Partial<AddressFormData> & { addressId?: string };
};

export type PasswordChangeInput = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

const parseGraphqlErrors = (response: { data?: { errors?: Array<{ message?: string }> } }) => {
  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "Request failed");
  }
};

const parseMutationErrors = (
  errors: Array<{ message?: string }> | undefined,
  fallback: string,
) => {
  if (errors?.length) {
    throw new Error(errors[0]?.message || fallback);
  }
};

export const useAccountSettings = () => {
  const queryClient = useQueryClient();

  const updateProfileMutation = useMutation({
    mutationFn: async (input: AccountProfileInput) => {
      const profileResponse = await axiosInstance.post("", {
        query: GRAPHQL_QUERIES.USER_PROFILE,
      });
      parseGraphqlErrors(profileResponse);

      const me = profileResponse.data?.data?.me;
      if (!me?.id) throw new Error("Not authenticated");

      const existingMeta = (me.metadata ?? []) as Array<{ key: string; value: string }>;
      const filtered = existingMeta.filter(
        (m) => m.key !== PROFILE_PHONE_KEY && m.key !== PROFILE_COUNTRY_CODE_KEY,
      );

      const updateResponse = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.ACCOUNT_UPDATE,
        variables: {
          input: {
            firstName: input.firstName.trim(),
            lastName: input.lastName.trim(),
            metadata: [
              ...filtered,
              { key: PROFILE_PHONE_KEY, value: input.phone.trim() },
              { key: PROFILE_COUNTRY_CODE_KEY, value: input.countryCode.trim() },
            ],
          },
        },
      });
      parseGraphqlErrors(updateResponse);
      const updateData = updateResponse.data?.data?.accountUpdate;
      parseMutationErrors(updateData?.errors, "Failed to update profile");

      if (input.address?.addressId && input.address.name) {
        const addrInput = formDataToSaleorAddress({
          name: input.address.name,
          countryCode: input.address.countryCode ?? input.countryCode,
          mobile: input.address.mobile ?? input.phone,
          address1: input.address.address1 ?? "",
          address2: input.address.address2 ?? "",
          country: input.address.country ?? "",
          state: input.address.state ?? "",
          city: input.address.city ?? "",
          pincode: input.address.pincode ?? "",
          addressType: input.address.addressType ?? "home",
          isDefault: input.address.isDefault ?? true,
        });

        const addrResponse = await axiosInstance.post("", {
          query: GRAPHQL_MUTATIONS.ACCOUNT_ADDRESS_UPDATE,
          variables: { id: input.address.addressId, input: addrInput },
        });
        parseGraphqlErrors(addrResponse);
        const addrData = addrResponse.data?.data?.accountAddressUpdate;
        parseMutationErrors(addrData?.errors, "Failed to update address");
      }

      return updateData?.user;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["user"] });
      void queryClient.invalidateQueries({ queryKey: addressesQueryKey });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: async (input: PasswordChangeInput) => {
      if (!input.currentPassword.trim()) {
        throw new Error("Current password is required.");
      }
      if (!input.newPassword.trim()) {
        throw new Error("New password is required.");
      }
      if (input.newPassword !== input.confirmPassword) {
        throw new Error("New password and confirm password do not match.");
      }

      const validation = validateNewPassword(input.newPassword);
      if (!validation.valid) {
        throw new Error(validation.errors[0]);
      }

      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.PASSWORD_CHANGE,
        variables: {
          oldPassword: input.currentPassword,
          newPassword: input.newPassword,
        },
      });
      parseGraphqlErrors(response);
      const data = response.data?.data?.passwordChange;
      parseMutationErrors(data?.errors, "Failed to change password");
      return data?.user;
    },
    onSuccess: async () => {
      try {
        await recordPasswordChangeAccessLog(true);
      } catch {
        /* non-blocking */
      }
      void queryClient.invalidateQueries({ queryKey: ["user"] });
      void queryClient.invalidateQueries({ queryKey: securitySessionsQueryKey });
    },
    onError: async () => {
      try {
        await recordPasswordChangeAccessLog(false);
      } catch {
        /* non-blocking */
      }
      void queryClient.invalidateQueries({ queryKey: securitySessionsQueryKey });
    },
  });

  return {
    updateProfile: updateProfileMutation.mutateAsync,
    changePassword: changePasswordMutation.mutateAsync,
    isUpdatingProfile: updateProfileMutation.isPending,
    isChangingPassword: changePasswordMutation.isPending,
  };
};
