import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import {
  GRAPHQL_MUTATIONS,
  GRAPHQL_QUERIES,
  WALLET_BALANCE_METADATA_KEY,
  WALLET_CURRENCY_METADATA_KEY,
} from "@/api/apiRoutes";
import {
  GUEST_WALLET_STORAGE_KEY,
} from "@/constants/userMetadata";
import type { WalletState } from "@/types/payment";
import { tokenService } from "@/utils/tokenService";

export const walletQueryKey = ["wallet"] as const;

export const walletQueryKeyFor = (authenticated: boolean, currency: string) =>
  [...walletQueryKey, authenticated ? "auth" : "guest", currency] as const;

const DEFAULT_WALLET: WalletState = { balance: 0, currency: "USD" };

const readGuestWallet = (): WalletState => {
  if (typeof window === "undefined") return DEFAULT_WALLET;
  try {
    const raw = localStorage.getItem(GUEST_WALLET_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as WalletState) : DEFAULT_WALLET;
  } catch {
    return DEFAULT_WALLET;
  }
};

const writeGuestWallet = (wallet: WalletState) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(GUEST_WALLET_STORAGE_KEY, JSON.stringify(wallet));
};

const parseMetadataWallet = (
  metadata: Array<{ key: string; value: string }> | undefined,
  fallbackCurrency: string,
): WalletState => {
  const balanceEntry = metadata?.find((m) => m.key === WALLET_BALANCE_METADATA_KEY);
  const currencyEntry = metadata?.find((m) => m.key === WALLET_CURRENCY_METADATA_KEY);
  const balance = balanceEntry?.value ? Number(balanceEntry.value) : 0;
  return {
    balance: Number.isFinite(balance) ? balance : 0,
    currency: currencyEntry?.value || fallbackCurrency,
  };
};

export const useWallet = (currency = "USD") => {
  const queryClient = useQueryClient();
  const isAuthenticated = tokenService.isAuthenticated();

  const query = useQuery({
    queryKey: walletQueryKeyFor(isAuthenticated, currency),
    queryFn: async (): Promise<WalletState> => {
      if (!tokenService.isAuthenticated()) return readGuestWallet();

      const response = await axiosInstance.post("", {
        query: GRAPHQL_QUERIES.USER_PROFILE,
      });
      if (response.data?.errors?.length) {
        throw new Error(response.data.errors[0]?.message || "Failed to load wallet");
      }
      return parseMetadataWallet(response.data?.data?.me?.metadata, currency);
    },
    staleTime: 30_000,
    retry: 1,
    refetchOnMount: "always",
  });

  const updateMutation = useMutation({
    mutationFn: async (wallet: WalletState) => {
      if (!tokenService.isAuthenticated()) {
        writeGuestWallet(wallet);
        return wallet;
      }

      const profileResponse = await axiosInstance.post("", {
        query: GRAPHQL_QUERIES.USER_PROFILE,
      });
      const existing = (profileResponse.data?.data?.me?.metadata ?? []) as Array<{
        key: string;
        value: string;
      }>;

      const filtered = existing.filter(
        (m) => m.key !== WALLET_BALANCE_METADATA_KEY && m.key !== WALLET_CURRENCY_METADATA_KEY,
      );

      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.ACCOUNT_UPDATE,
        variables: {
          input: {
            metadata: [
              ...filtered,
              { key: WALLET_BALANCE_METADATA_KEY, value: String(wallet.balance) },
              { key: WALLET_CURRENCY_METADATA_KEY, value: wallet.currency },
            ],
          },
        },
      });

      if (response.data?.errors?.length) {
        throw new Error(response.data.errors[0]?.message || "Failed to update wallet");
      }
      const errors = response.data?.data?.accountUpdate?.errors;
      if (errors?.length) throw new Error(errors[0]?.message || "Failed to update wallet");

      return wallet;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: walletQueryKey }),
  });

  return {
    wallet: query.data ?? DEFAULT_WALLET,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    updateWallet: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
  };
};
