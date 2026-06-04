import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS, GRAPHQL_QUERIES } from "@/api/apiRoutes";
import { ACTIVE_CHECKOUT_METADATA_KEY } from "@/constants/userMetadata";
import { tokenService } from "@/utils/tokenService";

export const parseActiveCheckoutIdFromMetadata = (
  metadata: Array<{ key: string; value: string }> | undefined,
): string | null => {
  const entry = metadata?.find((m) => m.key === ACTIVE_CHECKOUT_METADATA_KEY);
  const id = entry?.value?.trim();
  return id || null;
};

/** Persist active checkout id on the Saleor user for cross-device cart restore. */
export async function persistActiveCheckoutId(checkoutId: string): Promise<void> {
  if (!tokenService.isAuthenticated() || !checkoutId.trim()) return;

  const profileResponse = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.USER_PROFILE,
  });
  const existing = (profileResponse.data?.data?.me?.metadata ?? []) as Array<{
    key: string;
    value: string;
  }>;
  const filtered = existing.filter((m) => m.key !== ACTIVE_CHECKOUT_METADATA_KEY);

  const response = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.ACCOUNT_UPDATE,
    variables: {
      input: {
        metadata: [
          ...filtered,
          { key: ACTIVE_CHECKOUT_METADATA_KEY, value: checkoutId },
        ],
      },
    },
  });

  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "Failed to save cart session");
  }

  const data = response.data?.data?.accountUpdate;
  if (data?.errors?.length) {
    throw new Error(data.errors[0].message || "Failed to save cart session");
  }
}
