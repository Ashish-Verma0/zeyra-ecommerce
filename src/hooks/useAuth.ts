import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { useAuthSession } from "@/hooks/useAuthSession";
import { tokenService } from "@/utils/tokenService";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_QUERIES } from "@/api/apiRoutes";
import { performUserLogout } from "@/utils/userLogout";

export const useAuth = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const isAuthenticated = useAuthSession();

  const { data: user, isLoading, error } = useQuery({
    queryKey: ["user"],
    queryFn: async () => {
      const response = await axiosInstance.post("", {
        query: GRAPHQL_QUERIES.USER_PROFILE,
      });

      if (response.data?.errors) {
        const errorMessage = response.data.errors[0]?.message || "Failed to fetch user";
        throw new Error(errorMessage);
      }

      const me = response.data?.data?.me;
      if (me) {
        return me;
      }

      tokenService.clearTokens();
      queryClient.removeQueries({ queryKey: ["user"] });
      throw new Error("Not authenticated");
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const logout = () => {
    void performUserLogout(queryClient).then(() => {
      navigate("/", { replace: true });
    });
  };

  return {
    user,
    isLoading,
    error,
    isAuthenticated,
    logout,
  };
};

