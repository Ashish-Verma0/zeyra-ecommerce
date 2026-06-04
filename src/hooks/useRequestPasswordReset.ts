import { useMutation } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import {
  GRAPHQL_MUTATIONS,
  SALEOR_CHANNEL,
  getPasswordResetRedirectUrl,
} from "@/api/apiRoutes";

export const useRequestPasswordReset = () =>
  useMutation({
    mutationFn: async (email: string): Promise<void> => {
      const redirectUrl = getPasswordResetRedirectUrl();
      if (!redirectUrl) {
        throw new Error("Password reset redirect URL is not configured");
      }

      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.REQUEST_PASSWORD_RESET,
        variables: {
          email: email.trim(),
          redirectUrl,
          channel: SALEOR_CHANNEL,
        },
      });

      if (response.data?.errors?.length) {
        throw new Error(response.data.errors[0]?.message || "Request failed");
      }

      const data = response.data?.data?.requestPasswordReset;
      if (data?.errors?.length) {
        throw new Error(data.errors[0].message || "Request failed");
      }
    },
  });
