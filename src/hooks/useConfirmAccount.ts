import { useMutation } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS } from "@/api/apiRoutes";

export const useConfirmAccount = () =>
  useMutation({
    mutationFn: async (variables: { email: string; token: string }): Promise<void> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.CONFIRM_ACCOUNT,
        variables: {
          email: variables.email.trim(),
          token: variables.token.trim(),
        },
      });

      if (response.data?.errors?.length) {
        throw new Error(response.data.errors[0]?.message || "Confirmation failed");
      }

      const data = response.data?.data?.confirmAccount;
      if (data?.errors?.length) {
        throw new Error(data.errors[0].message || "Confirmation failed");
      }
    },
  });
