import type { QueryClient } from "@tanstack/react-query";
import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_QUERIES, SALEOR_CHANNEL } from "@/api/apiRoutes";
import {
  getCheckoutId,
  setCheckoutInCache,
} from "@/hooks/useCheckout";
import { attachCheckoutCustomerToUser } from "@/utils/attachCheckoutCustomer";
import { parseActiveCheckoutIdFromMetadata, persistActiveCheckoutId } from "@/utils/checkoutAccountSync";
import type { CheckoutNode } from "@/utils/checkoutMapper";
import { tokenService } from "@/utils/tokenService";

type CheckoutListNode = {
  id: string;
  token: string;
  updatedAt?: string | null;
  lines?: Array<{ id: string }> | null;
};

async function fetchCheckoutById(checkoutId: string): Promise<CheckoutNode | null> {
  const response = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.CHECKOUT,
    variables: { id: checkoutId },
  });

  if (response.data?.errors?.length) {
    return null;
  }

  return (response.data?.data?.checkout as CheckoutNode | null) ?? null;
}

async function fetchUserCheckoutCandidates(): Promise<{
  checkouts: CheckoutListNode[];
  metadataCheckoutId: string | null;
}> {
  const response = await axiosInstance.post("", {
    query: GRAPHQL_QUERIES.USER_SHOP_SYNC,
    variables: { channel: SALEOR_CHANNEL, first: 10 },
  });

  if (response.data?.errors?.length) {
    return { checkouts: [], metadataCheckoutId: null };
  }

  const me = response.data?.data?.me;
  if (!me) {
    return { checkouts: [], metadataCheckoutId: null };
  }

  const edges = me.checkouts?.edges ?? [];
  const checkouts = edges
    .map((edge: { node?: CheckoutListNode }) => edge?.node)
    .filter((node: CheckoutListNode | undefined): node is CheckoutListNode => Boolean(node?.id));

  return {
    checkouts,
    metadataCheckoutId: parseActiveCheckoutIdFromMetadata(me.metadata),
  };
}

function lineCount(checkout: CheckoutNode | CheckoutListNode | null | undefined): number {
  return checkout?.lines?.length ?? 0;
}

function pickBestCheckoutSummary(
  checkouts: CheckoutListNode[],
  preferredId: string | null,
): CheckoutListNode | null {
  if (!checkouts.length) return null;

  const sorted = [...checkouts].sort((a, b) => {
    const lineDiff = lineCount(b) - lineCount(a);
    if (lineDiff !== 0) return lineDiff;
    const timeA = a.updatedAt ? Date.parse(a.updatedAt) : 0;
    const timeB = b.updatedAt ? Date.parse(b.updatedAt) : 0;
    return timeB - timeA;
  });

  if (preferredId) {
    const preferred = sorted.find((c) => c.id === preferredId);
    if (preferred && lineCount(preferred) >= lineCount(sorted[0])) {
      return preferred;
    }
  }

  return sorted[0] ?? null;
}

async function resolveServerCheckout(
  checkouts: CheckoutListNode[],
  metadataCheckoutId: string | null,
): Promise<CheckoutNode | null> {
  const summary = pickBestCheckoutSummary(checkouts, metadataCheckoutId);
  const idsToTry = [
    metadataCheckoutId,
    summary?.id ?? null,
    ...checkouts.map((c) => c.id),
  ].filter((id, index, arr): id is string => Boolean(id) && arr.indexOf(id) === index);

  let best: CheckoutNode | null = null;
  let bestLines = 0;

  for (const id of idsToTry) {
    const checkout = await fetchCheckoutById(id);
    const count = lineCount(checkout);
    if (count > bestLines) {
      best = checkout;
      bestLines = count;
    } else if (!best && checkout) {
      best = checkout;
    }
  }

  return best;
}

/**
 * After login (or on a new device), restore the user's Saleor checkout so cart
 * matches other systems. Prefers the checkout with the most line items.
 */
export async function syncUserCheckoutAcrossDevices(
  queryClient: QueryClient,
): Promise<CheckoutNode | null> {
  if (!tokenService.isAuthenticated()) return null;

  const localId = getCheckoutId();
  const localCheckout = localId ? await fetchCheckoutById(localId) : null;
  const localLines = lineCount(localCheckout);

  const { checkouts, metadataCheckoutId } = await fetchUserCheckoutCandidates();
  const serverCheckout = await resolveServerCheckout(checkouts, metadataCheckoutId);
  const serverLines = lineCount(serverCheckout);

  let winner: CheckoutNode | null = null;

  if (serverLines > localLines) {
    winner = serverCheckout;
  } else if (localLines > 0) {
    winner = localCheckout;
    try {
      await attachCheckoutCustomerToUser(queryClient);
    } catch {
      /* attach may fail if already linked */
    }
  } else if (serverCheckout) {
    winner = serverCheckout;
  } else {
    winner = localCheckout;
  }

  if (!winner?.id) return null;

  setCheckoutInCache(queryClient, winner);
  try {
    await persistActiveCheckoutId(winner.id);
  } catch {
    /* metadata backup is best-effort */
  }

  return winner;
}
