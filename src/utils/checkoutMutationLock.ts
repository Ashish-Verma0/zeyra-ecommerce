import { isCheckoutShippingRaceError } from "@/utils/checkoutErrors";

/**
 * Serializes Saleor checkout shipping mutations.
 * Parallel `checkoutShippingAddressUpdate` + `checkoutDeliveryMethodUpdate`
 * can cause DB errors: unique_for_checkout (is_valid=false duplicate).
 */
let mutationChain: Promise<unknown> = Promise.resolve();

export function runCheckoutMutation<T>(fn: () => Promise<T>): Promise<T> {
  const run = mutationChain.then(() => fn());
  mutationChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export { isCheckoutShippingRaceError };

const RACE_RETRY_DELAY_MS = 500;

/** Line add + shipping mutations in one queue; single retry on race. */
export async function runCheckoutMutationWithRetry<T>(
  fn: () => Promise<T>,
  retries = 1,
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await runCheckoutMutation(fn);
    } catch (error) {
      lastError = error;
      if (!isCheckoutShippingRaceError(error) || attempt >= retries) {
        throw error;
      }
      await new Promise((r) => setTimeout(r, RACE_RETRY_DELAY_MS * (attempt + 1)));
    }
  }
  throw lastError;
}
