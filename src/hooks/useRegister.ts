import { useMutation } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import {
  GRAPHQL_MUTATIONS,
  SALEOR_CHANNEL,
  getAccountConfirmRedirectUrl,
} from "@/api/apiRoutes";

export type RegisterMetadataItem = { key: string; value: string };

export type RegisterInput = {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  /** Saleor `AccountRegisterInput.metadata` — e.g. address from signup step 1 */
  metadata?: RegisterMetadataItem[];
};

export type RegisterResult = {
  requiresConfirmation: boolean;
  user: { id: string; email: string; isActive: boolean } | null;
};

export const useRegister = () =>
  useMutation({
    mutationFn: async (input: RegisterInput): Promise<RegisterResult> => {
      const redirectUrl = getAccountConfirmRedirectUrl();
      const registerInput: Record<string, unknown> = {
        email: input.email,
        password: input.password,
        channel: SALEOR_CHANNEL,
      };
      if (input.firstName?.trim()) {
        registerInput.firstName = input.firstName.trim();
      }
      if (input.lastName?.trim()) {
        registerInput.lastName = input.lastName.trim();
      }
      if (input.metadata?.length) {
        registerInput.metadata = input.metadata;
      }
      if (redirectUrl) {
        registerInput.redirectUrl = redirectUrl;
      }

      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.ACCOUNT_REGISTER,
        variables: { input: registerInput },
      });

      if (response.data?.errors?.length) {
        throw new Error(response.data.errors[0]?.message || "Registration failed");
      }

      const data = response.data?.data?.accountRegister;
      if (data?.errors?.length) {
        throw new Error(data.errors[0].message || "Registration failed");
      }

      return {
        requiresConfirmation: Boolean(data?.requiresConfirmation),
        user: data?.user ?? null,
      };
    },
  });
