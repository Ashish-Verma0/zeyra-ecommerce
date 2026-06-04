import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getCheckoutId, setCheckoutInCache } from "@/hooks/useCheckout";
import { useCheckoutFlow } from "@/hooks/useCheckoutFlow";
import { useCart } from "@/contexts/CartContext";
import type { AddressListItem } from "@/types/address";
import type { CheckoutNode, CheckoutShippingMethod } from "@/utils/checkoutMapper";
import { buildAddressSyncKey } from "@/utils/addressFormHydration";
import { updateCheckoutDeliveryMethod } from "@/utils/checkoutAddress";
import { isCheckoutShippingRaceError } from "@/utils/checkoutErrors";

const ADDRESS_PREVIEW_DEBOUNCE_MS = 500;

function buildPreviewKey(address: AddressListItem, shippingVoucherCode: string | null): string {
  return `${getCheckoutId() ?? "none"}:${address.id}:${buildAddressSyncKey(address)}:${shippingVoucherCode ?? ""}`;
}

function resolveShippingSource(
  isStale: boolean,
  selectedAddressId: string,
  resolvedAddressId: string | null,
  previewCheckout: CheckoutNode | null,
  checkout: CheckoutNode | null | undefined,
): CheckoutNode | null | undefined {
  if (isStale) return checkout;
  if (resolvedAddressId === selectedAddressId && previewCheckout) return previewCheckout;
  return checkout;
}

export function useAddressShippingPreview(
  enabled: boolean,
  selectedAddressId: string,
  addresses: AddressListItem[],
  shippingVoucherCode: string | null = null,
) {
  const queryClient = useQueryClient();
  const { checkout, refreshShippingVoucherAddress } = useCart();
  const { applyAddressToCheckout } = useCheckoutFlow();

  const addressesRef = useRef(addresses);
  addressesRef.current = addresses;

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) ?? null,
    [addresses, selectedAddressId],
  );
  const selectedAddressSyncKey = useMemo(
    () => buildAddressSyncKey(selectedAddress),
    [selectedAddress],
  );

  const shippingVoucherCodeRef = useRef(shippingVoucherCode);
  shippingVoucherCodeRef.current = shippingVoucherCode;

  const applyAddressRef = useRef(applyAddressToCheckout);
  applyAddressRef.current = applyAddressToCheckout;

  const refreshVoucherRef = useRef(refreshShippingVoucherAddress);
  refreshVoucherRef.current = refreshShippingVoucherAddress;

  const requestRef = useRef(0);
  const lastSuccessKeyRef = useRef<string | null>(null);
  const inFlightKeyRef = useRef<string | null>(null);
  const activePreviewRef = useRef<Promise<void> | null>(null);
  const isBusyRef = useRef(false);

  const [shippingError, setShippingError] = useState<string | null>(null);
  const [isUpdatingMethod, setIsUpdatingMethod] = useState(false);
  const [isPreviewMutating, setIsPreviewMutating] = useState(false);
  const [resolvedAddressId, setResolvedAddressId] = useState<string | null>(null);
  const [previewCheckout, setPreviewCheckout] = useState<CheckoutNode | null>(null);

  const syncCheckout = useCallback(
    (updated: CheckoutNode) => {
      setCheckoutInCache(queryClient, updated);
      setPreviewCheckout(updated);
    },
    [queryClient],
  );

  const runAddressPreview = useCallback(
    async (address: AddressListItem, previewKey: string) => {
      if (inFlightKeyRef.current === previewKey) {
        await activePreviewRef.current;
        return;
      }

      const reqId = ++requestRef.current;
      inFlightKeyRef.current = previewKey;
      setShippingError(null);
      setIsPreviewMutating(true);
      isBusyRef.current = true;

      const voucherCode = shippingVoucherCodeRef.current;

      const task = (async () => {
        try {
          const updated = voucherCode
            ? await refreshVoucherRef.current(address, voucherCode)
            : await applyAddressRef.current(address);
          if (requestRef.current !== reqId) return;

          syncCheckout(updated);
          setResolvedAddressId(address.id);
          lastSuccessKeyRef.current = previewKey;
        } catch (error) {
          if (requestRef.current !== reqId) return;

          lastSuccessKeyRef.current = null;
          setResolvedAddressId(address.id);

          const message =
            error instanceof Error ? error.message : "Could not calculate shipping.";
          if (isCheckoutShippingRaceError(error)) {
            setShippingError(
              "Shipping update failed. Your cart is still saved — select the address again in a moment.",
            );
          } else {
            setShippingError(message);
          }
        } finally {
          if (inFlightKeyRef.current === previewKey) {
            inFlightKeyRef.current = null;
          }
          if (requestRef.current === reqId) {
            setIsPreviewMutating(false);
            isBusyRef.current = false;
          }
        }
      })();

      activePreviewRef.current = task;
      await task;
      if (activePreviewRef.current === task) {
        activePreviewRef.current = null;
      }
    },
    [syncCheckout],
  );

  const waitForAddressPreview = useCallback(async (): Promise<void> => {
    if (activePreviewRef.current) {
      await activePreviewRef.current;
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    if (!selectedAddressId || !selectedAddress) return;

    const address = selectedAddress;
    const previewKey = buildPreviewKey(address, shippingVoucherCode);

    if (lastSuccessKeyRef.current === previewKey) {
      setResolvedAddressId((prev) => (prev === selectedAddressId ? prev : selectedAddressId));
      return;
    }

    setResolvedAddressId(null);
    setPreviewCheckout(null);

    const timer = setTimeout(() => {
      void runAddressPreview(address, previewKey);
    }, ADDRESS_PREVIEW_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [enabled, selectedAddressId, selectedAddress, selectedAddressSyncKey, shippingVoucherCode, runAddressPreview]);

  useEffect(() => {
    if (enabled) return;
    inFlightKeyRef.current = null;
    setIsPreviewMutating(false);
  }, [enabled]);

  const updateShippingMethod = useCallback(
    async (deliveryMethodId: string) => {
      const checkoutId = getCheckoutId();
      if (!checkoutId) return;

      setIsUpdatingMethod(true);
      isBusyRef.current = true;
      setShippingError(null);
      try {
        const updated = await updateCheckoutDeliveryMethod(checkoutId, deliveryMethodId);
        syncCheckout(updated);
        if (selectedAddressId) {
          const address = addressesRef.current.find((a) => a.id === selectedAddressId);
          if (address) {
            lastSuccessKeyRef.current = buildPreviewKey(
              address,
              shippingVoucherCodeRef.current,
            );
          }
          setResolvedAddressId(selectedAddressId);
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Could not update shipping method.";
        setShippingError(
          isCheckoutShippingRaceError(error)
            ? "Updating shipping — please wait a moment and try again."
            : message,
        );
        throw error;
      } finally {
        setIsUpdatingMethod(false);
        isBusyRef.current = Boolean(activePreviewRef.current);
      }
    },
    [selectedAddressId, syncCheckout],
  );

  const isStale = Boolean(selectedAddressId) && resolvedAddressId !== selectedAddressId;
  const isShippingLoading = isPreviewMutating || isUpdatingMethod || isStale;
  const isShippingReady =
    Boolean(selectedAddressId) &&
    resolvedAddressId === selectedAddressId &&
    !isPreviewMutating &&
    !isUpdatingMethod;

  const shippingSource = resolveShippingSource(
    isStale,
    selectedAddressId,
    resolvedAddressId,
    previewCheckout,
    checkout,
  );

  const shippingMethods: CheckoutShippingMethod[] = isStale
    ? []
    : (shippingSource?.shippingMethods ?? []);
  const shippingAmount = isStale ? 0 : (shippingSource?.shippingPrice?.gross?.amount ?? 0);
  const shippingCurrency =
    shippingSource?.shippingPrice?.gross?.currency ??
    checkout?.lines[0]?.totalPrice?.gross?.currency ??
    "USD";
  const selectedDeliveryMethodId = isStale ? null : (shippingSource?.deliveryMethod?.id ?? null);
  const selectedShippingMethodListPrice = isStale
    ? null
    : (shippingMethods.find((m) => m.id === selectedDeliveryMethodId)?.price?.amount ?? null);
  const shippingMethodName = isStale
    ? null
    : (shippingMethods.find((m) => m.id === selectedDeliveryMethodId)?.name ??
      shippingSource?.deliveryMethod?.name ??
      null);

  return {
    shippingAmount,
    shippingCurrency,
    shippingMethodName,
    shippingMethods,
    selectedDeliveryMethodId,
    selectedShippingMethodListPrice,
    isShippingLoading,
    isShippingReady,
    isShippingStale: isStale,
    isPreviewMutating,
    isUpdatingShippingMethod: isUpdatingMethod,
    shippingError,
    updateShippingMethod,
    waitForAddressPreview,
  };
}
