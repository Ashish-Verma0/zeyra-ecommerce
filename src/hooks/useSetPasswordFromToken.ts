import { useMutation, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS } from "@/api/apiRoutes";
import { refreshShopDataAfterLogin } from "@/utils/refreshShopData";
import { tokenService } from "@/utils/tokenService";

export type SetPasswordResult = {
  token: string | null;
  refreshToken: string | null;
};

export const useSetPasswordFromToken = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (variables: {
      email: string;
      token: string;
      password: string;
      rememberMe?: boolean;
    }): Promise<SetPasswordResult> => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.SET_PASSWORD,
        variables: {
          email: variables.email.trim(),
          token: variables.token.trim(),
          password: variables.password,
        },
      });

      if (response.data?.errors?.length) {
        throw new Error(response.data.errors[0]?.message || "Could not set password");
      }

      const data = response.data?.data?.setPassword;
      if (data?.errors?.length) {
        throw new Error(data.errors[0].message || "Could not set password");
      }

      if (!data?.token || !data?.refreshToken) {
        throw new Error("Invalid response from server");
      }

      tokenService.setTokens(data.token, data.refreshToken, variables.rememberMe ?? false);

      return {
        token: data.token,
        refreshToken: data.refreshToken,
      };
    },
    onSuccess: async () => {
      await refreshShopDataAfterLogin(queryClient);
    },
  });
};
