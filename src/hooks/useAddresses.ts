import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS, GRAPHQL_QUERIES } from "@/api/apiRoutes";
import type { AddressFormData } from "@/components/AddNewAddress";
import { GUEST_ADDRESSES_STORAGE_KEY } from "@/constants/userMetadata";
import type { AddressListItem, SaleorAddressNode } from "@/types/address";
import {
  formDataToSaleorAddress,
  guestFormToListItem,
  saleorAddressToListItem,
} from "@/utils/addressMapper";
import { CHECKOUT_QUERY_ROOT, getCheckoutId } from "@/hooks/useCheckout";
import { tokenService } from "@/utils/tokenService";

export const addressesQueryKey = ["user-addresses"] as const;

export const addressesQueryKeyFor = (authenticated: boolean) =>
  [...addressesQueryKey, authenticated ? "auth" : "guest"] as const;

type GuestAddressRecord = AddressListItem;

const readGuestAddresses = (): GuestAddressRecord[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(GUEST_ADDRESSES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GuestAddressRecord[]) : [];
  } catch {
    return [];
  }
};

const writeGuestAddresses = (items: GuestAddressRecord[]) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(GUEST_ADDRESSES_STORAGE_KEY, JSON.stringify(items));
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
  if (errors?.length) throw new Error(errors[0]?.message || fallback);
};

/** After deleting the default address, promote the next one in list order. */
function pickNextDefaultId(list: AddressListItem[], deletedId: string): string | null {
  const deleted = list.find((a) => a.id === deletedId);
  if (!deleted?.isDefault) return null;

  const remaining = list.filter((a) => a.id !== deletedId);
  if (remaining.length === 0) return null;

  const deletedIndex = list.findIndex((a) => a.id === deletedId);
  const nextIndex = Math.min(deletedIndex, remaining.length - 1);
  return remaining[nextIndex]?.id ?? remaining[0].id;
}

function applyGuestDefaultFlags(list: AddressListItem[], defaultId: string): AddressListItem[] {
  return list.map((a) => ({
    ...a,
    isDefault: a.id === defaultId,
    formData: { ...a.formData, isDefault: a.id === defaultId },
  }));
}

export const useAddresses = () => {
  const queryClient = useQueryClient();
  const isAuthenticated = tokenService.isAuthenticated();

  const query = useQuery({
    queryKey: addressesQueryKeyFor(isAuthenticated),
    queryFn: async (): Promise<AddressListItem[]> => {
      if (!tokenService.isAuthenticated()) {
        return readGuestAddresses();
      }

      const response = await axiosInstance.post("", {
        query: GRAPHQL_QUERIES.USER_ADDRESSES,
      });
      parseGraphqlErrors(response);

      const addresses = (response.data?.data?.me?.addresses ?? []) as SaleorAddressNode[];
      return addresses.map((addr, index) => saleorAddressToListItem(addr, index));
    },
    staleTime: 30_000,
    retry: 1,
    refetchOnMount: "always",
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: addressesQueryKey });
    const checkoutId = getCheckoutId();
    if (checkoutId) {
      await queryClient.invalidateQueries({
        queryKey: [CHECKOUT_QUERY_ROOT, checkoutId],
      });
      await queryClient.refetchQueries({
        queryKey: [CHECKOUT_QUERY_ROOT, checkoutId],
        type: "active",
      });
    } else {
      await queryClient.invalidateQueries({ queryKey: [CHECKOUT_QUERY_ROOT] });
    }
  };

  /** Marks the given Saleor address as the default shipping address. */
  const setSaleorDefaultAddress = async (id: string) => {
    const response = await axiosInstance.post("", {
      query: GRAPHQL_MUTATIONS.ACCOUNT_SET_DEFAULT_ADDRESS,
      variables: { id, type: "SHIPPING" },
    });
    parseGraphqlErrors(response);
    const data = response.data?.data?.accountSetDefaultAddress;
    parseMutationErrors(data?.errors, "Failed to set default address");
  };

  const setGuestDefaultAddress = (id: string) => {
    const next = readGuestAddresses().map((a) => ({
      ...a,
      isDefault: a.id === id,
      formData: { ...a.formData, isDefault: a.id === id },
    }));
    writeGuestAddresses(next);
  };

  const createMutation = useMutation({
    // Every new address becomes the default shipping address automatically.
    mutationFn: async (form: AddressFormData) => {
      if (!tokenService.isAuthenticated()) {
        const id = `guest-${Date.now()}`;
        const list = readGuestAddresses().map((a) => ({
          ...a,
          isDefault: false,
          formData: { ...a.formData, isDefault: false },
        }));
        const item = guestFormToListItem({ ...form, isDefault: true }, id, list.length);
        writeGuestAddresses([...list, item]);
        return item;
      }

      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.ACCOUNT_ADDRESS_CREATE,
        variables: {
          input: formDataToSaleorAddress(form),
          type: "SHIPPING",
        },
      });
      parseGraphqlErrors(response);
      const data = response.data?.data?.accountAddressCreate;
      parseMutationErrors(data?.errors, "Failed to add address");
      const addr = data?.address as SaleorAddressNode;
      await setSaleorDefaultAddress(addr.id);
      return saleorAddressToListItem(addr, 0);
    },
    onSuccess: async () => {
      await invalidate();
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, form }: { id: string; form: AddressFormData }) => {
      if (!tokenService.isAuthenticated()) {
        const list = readGuestAddresses();
        const next = list.map((item, index) => {
          if (item.id !== id) {
            if (form.isDefault) {
              return { ...item, isDefault: false, formData: { ...item.formData, isDefault: false } };
            }
            return item;
          }
          return guestFormToListItem(form, id, index);
        });
        writeGuestAddresses(next);
        return next.find((a) => a.id === id)!;
      }

      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.ACCOUNT_ADDRESS_UPDATE,
        variables: { id, input: formDataToSaleorAddress(form) },
      });
      parseGraphqlErrors(response);
      const data = response.data?.data?.accountAddressUpdate;
      parseMutationErrors(data?.errors, "Failed to update address");
      const updated = data.address as SaleorAddressNode;
      if (form.isDefault && !updated.isDefaultShippingAddress) {
        await setSaleorDefaultAddress(updated.id);
      }
      return saleorAddressToListItem(updated, 0);
    },
    onSuccess: async () => {
      await invalidate();
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!tokenService.isAuthenticated()) {
        setGuestDefaultAddress(id);
        return;
      }
      await setSaleorDefaultAddress(id);
    },
    onSuccess: async () => {
      await invalidate();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!tokenService.isAuthenticated()) {
        const list = readGuestAddresses();
        const remaining = list.filter((a) => a.id !== id);
        const nextDefaultId = pickNextDefaultId(list, id);
        writeGuestAddresses(
          nextDefaultId ? applyGuestDefaultFlags(remaining, nextDefaultId) : remaining,
        );
        return;
      }

      const cached =
        queryClient.getQueryData<AddressListItem[]>(
          addressesQueryKeyFor(true),
        ) ?? [];

      const response = await axiosInstance.post("", {
        query: GRAPHQL_MUTATIONS.ACCOUNT_ADDRESS_DELETE,
        variables: { id },
      });
      parseGraphqlErrors(response);
      const data = response.data?.data?.accountAddressDelete;
      parseMutationErrors(data?.errors, "Failed to delete address");

      const nextDefaultId = pickNextDefaultId(cached, id);
      if (nextDefaultId) {
        await setSaleorDefaultAddress(nextDefaultId);
      }
    },
    onSuccess: async () => {
      await invalidate();
    },
  });

  return {
    addresses: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    createAddress: createMutation.mutateAsync,
    updateAddress: updateMutation.mutateAsync,
    deleteAddress: deleteMutation.mutateAsync,
    setDefaultAddress: setDefaultMutation.mutateAsync,
    isSaving:
      createMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending ||
      setDefaultMutation.isPending,
  };
};
