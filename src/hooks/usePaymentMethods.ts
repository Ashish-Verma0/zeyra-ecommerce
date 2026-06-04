import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS, GRAPHQL_QUERIES, PAYMENT_METHODS_METADATA_KEY } from "@/api/apiRoutes";
import { GUEST_PAYMENT_METHODS_STORAGE_KEY } from "@/constants/userMetadata";
import type {
  NewBankPaymentInput,
  NewCardPaymentInput,
  PaymentGatewayOption,
  SavedPaymentMethod,
} from "@/types/payment";
import { tokenService } from "@/utils/tokenService";
import type { CheckoutNode } from "@/utils/checkoutMapper";

export const paymentMethodsQueryKey = ["payment-methods"] as const;

export const paymentMethodsQueryKeyFor = (authenticated: boolean) =>
  [...paymentMethodsQueryKey, authenticated ? "auth" : "guest"] as const;

const readGuestMethods = (): SavedPaymentMethod[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_PAYMENT_METHODS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedPaymentMethod[]) : [];
  } catch {
    return [];
  }
};

const writeGuestMethods = (items: SavedPaymentMethod[]) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(GUEST_PAYMENT_METHODS_STORAGE_KEY, JSON.stringify(items));
};

const parseSavedMethods = (
  metadata: Array<{ key: string; value: string }> | undefined,
): SavedPaymentMethod[] => {
  const entry = metadata?.find((m) => m.key === PAYMENT_METHODS_METADATA_KEY);
  if (!entry?.value) return [];
  try {
    const parsed = JSON.parse(entry.value) as SavedPaymentMethod[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const maskCard = (num: string) => num.replace(/\s/g, "").slice(-4);

export function mapCheckoutGateways(checkout: CheckoutNode | null | undefined): PaymentGatewayOption[] {
  return (
    checkout?.availablePaymentGateways?.map((g) => ({
      id: g.id,
      name: g.name,
      currencies: g.currencies ?? [],
    })) ?? []
  );
}

const isMaskedValue = (value: string) => value.includes("*");

function cardLast4FromInput(cardNumber: string, fallback?: string): string {
  const digits = cardNumber.replace(/\s/g, "");
  if (!digits) return fallback ?? "";
  if (isMaskedValue(digits)) return fallback ?? digits.slice(-4);
  return digits.slice(-4);
}

export function cardInputToSavedMethod(input: NewCardPaymentInput): SavedPaymentMethod {
  const last4 = cardLast4FromInput(input.cardNumber);
  return {
    id: `card-${Date.now()}`,
    type: "card",
    title: input.cardHolder.trim() || "Credit Card",
    subtitle: `**** **** **** ${last4}`,
    isPrimary: input.isPrimary,
    isActive: true,
    expiry: input.expiry.trim() || undefined,
    cardLast4: last4,
    createdAt: new Date().toISOString(),
  };
}

export function mergeCardUpdate(
  existing: SavedPaymentMethod,
  input: NewCardPaymentInput,
): SavedPaymentMethod {
  const last4 = cardLast4FromInput(input.cardNumber, existing.cardLast4);
  const holder = input.cardHolder.trim();
  return {
    ...existing,
    type: "card",
    title: holder || existing.title,
    subtitle: `**** **** **** ${last4}`,
    cardLast4: last4,
    expiry: input.expiry.trim() || existing.expiry,
    isPrimary: input.isPrimary,
    isActive: existing.isActive ?? true,
  };
}

export function bankInputToSavedMethod(input: NewBankPaymentInput): SavedPaymentMethod {
  const digits = input.accountNumber.replace(/\s/g, "");
  const last4 = isMaskedValue(digits)
    ? digits.replace(/\D/g, "").slice(-4)
    : digits.slice(-4);
  return {
    id: `bank-${Date.now()}`,
    type: "bank",
    title: `${input.firstName} ${input.lastName}`.trim(),
    subtitle: `${input.type === "business" ? "Business" : "Personal"} · ****${last4}`,
    isPrimary: input.isPrimary,
    isActive: true,
    bankName: input.type,
    createdAt: new Date().toISOString(),
  };
}

export function mergeBankUpdate(
  existing: SavedPaymentMethod,
  input: NewBankPaymentInput,
): SavedPaymentMethod {
  const digits = input.accountNumber.replace(/\s/g, "");
  const last4 = isMaskedValue(digits)
    ? (existing.cardLast4 ?? digits.replace(/\D/g, "").slice(-4))
    : digits.slice(-4);
  const title = `${input.firstName} ${input.lastName}`.trim();
  return {
    ...existing,
    type: "bank",
    title: title || existing.title,
    subtitle: `${input.type === "business" ? "Business" : "Personal"} · ****${last4}`,
    bankName: input.type,
    cardLast4: last4,
    isPrimary: input.isPrimary,
    isActive: existing.isActive ?? true,
  };
}

async function loadCurrentMethods(): Promise<SavedPaymentMethod[]> {
  if (!tokenService.isAuthenticated()) return readGuestMethods();
  const response = await axiosInstance.post("", { query: GRAPHQL_QUERIES.USER_PROFILE });
  return parseSavedMethods(response.data?.data?.me?.metadata);
}

/** Keep order snapshot fresh immediately after cart payment edits. */
function setPaymentMethodsCache(queryClient: QueryClient, methods: SavedPaymentMethod[]): void {
  const authenticated = tokenService.isAuthenticated();
  queryClient.setQueryData(paymentMethodsQueryKeyFor(authenticated), methods);
  queryClient.setQueryData(paymentMethodsQueryKeyFor(!authenticated), methods);
}

export const usePaymentMethods = () => {
  const queryClient = useQueryClient();
  const isAuthenticated = tokenService.isAuthenticated();

  const query = useQuery({
    queryKey: paymentMethodsQueryKeyFor(isAuthenticated),
    queryFn: async (): Promise<SavedPaymentMethod[]> => {
      if (!tokenService.isAuthenticated()) return readGuestMethods();

      const response = await axiosInstance.post("", {
        query: GRAPHQL_QUERIES.USER_PROFILE,
      });
      if (response.data?.errors?.length) {
        throw new Error(response.data.errors[0]?.message || "Failed to load payment methods");
      }
      return parseSavedMethods(response.data?.data?.me?.metadata);
    },
    staleTime: 30_000,
    retry: 1,
    refetchOnMount: "always",
  });

  const persist = async (methods: SavedPaymentMethod[]) => {
    if (!tokenService.isAuthenticated()) {
      writeGuestMethods(methods);
      return;
    }

    const profileResponse = await axiosInstance.post("", {
      query: GRAPHQL_QUERIES.USER_PROFILE,
    });
    const existing = (profileResponse.data?.data?.me?.metadata ?? []) as Array<{
      key: string;
      value: string;
    }>;
    const filtered = existing.filter((m) => m.key !== PAYMENT_METHODS_METADATA_KEY);

    const response = await axiosInstance.post("", {
      query: GRAPHQL_MUTATIONS.ACCOUNT_UPDATE,
      variables: {
        input: {
          metadata: [
            ...filtered,
            { key: PAYMENT_METHODS_METADATA_KEY, value: JSON.stringify(methods) },
          ],
        },
      },
    });

    if (response.data?.errors?.length) {
      throw new Error(response.data.errors[0]?.message || "Failed to save payment methods");
    }
    const errors = response.data?.data?.accountUpdate?.errors;
    if (errors?.length) throw new Error(errors[0]?.message || "Failed to save payment methods");
  };

  const saveMutation = useMutation({
    mutationFn: async (method: SavedPaymentMethod) => {
      const current = await loadCurrentMethods();
      const next = method.isPrimary
        ? current.map((m) => ({ ...m, isPrimary: false }))
        : [...current];
      const saved = [...next, method];
      await persist(saved);
      return saved;
    },
    onSuccess: (saved) => {
      setPaymentMethodsCache(queryClient, saved);
      void queryClient.invalidateQueries({ queryKey: paymentMethodsQueryKey });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (method: SavedPaymentMethod) => {
      const current = await loadCurrentMethods();
      const exists = current.some((m) => m.id === method.id);
      if (!exists) {
        throw new Error("Payment method not found. Please refresh and try again.");
      }
      const next = current.map((m) => {
        if (m.id === method.id) return method;
        return method.isPrimary ? { ...m, isPrimary: false } : m;
      });
      await persist(next);
      return next;
    },
    onSuccess: (next) => {
      setPaymentMethodsCache(queryClient, next);
      void queryClient.invalidateQueries({ queryKey: paymentMethodsQueryKey });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const current = await loadCurrentMethods();
      const next = current.filter((m) => m.id !== id);
      await persist(next);
      return next;
    },
    onSuccess: (next) => {
      setPaymentMethodsCache(queryClient, next);
      void queryClient.invalidateQueries({ queryKey: paymentMethodsQueryKey });
    },
  });

  return {
    savedMethods: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    addMethod: saveMutation.mutateAsync,
    updateMethod: updateMutation.mutateAsync,
    deleteMethod: deleteMutation.mutateAsync,
    isSaving:
      saveMutation.isPending || updateMutation.isPending || deleteMutation.isPending,
  };
};
