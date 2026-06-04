import axiosInstance from "@/api/axiosInstance";
import { GRAPHQL_MUTATIONS } from "@/api/apiRoutes";
import type { PaymentGatewayOption, SavedPaymentMethod } from "@/types/payment";

type GraphqlError = { field?: string | null; message?: string; code?: string };

const parseTopLevelErrors = (response: { data?: { errors?: Array<{ message?: string }> } }) => {
  if (response.data?.errors?.length) {
    throw new Error(response.data.errors[0]?.message || "GraphQL request failed");
  }
};

const parseMutationErrors = (
  errors: GraphqlError[] | undefined,
  fallback: string,
) => {
  if (errors?.length) {
    const first = errors[0];
    throw new Error(first?.message || fallback);
  }
};

const ACTION_REQUIRED = new Set([
  "CHARGE_ACTION_REQUIRED",
  "AUTHORIZATION_ACTION_REQUIRED",
]);

/** Built-in Saleor plugin gateways (mirumee.payments.*) use checkoutPaymentCreate. */
export function isLegacyPluginGateway(gatewayId: string): boolean {
  return gatewayId.startsWith("mirumee.payments.");
}

/** Dummy Payment App / saleor.app — uses Transaction API + event payload. */
export function isDummyPaymentAppGateway(gatewayId: string, gatewayName?: string): boolean {
  const id = gatewayId.toLowerCase();
  const name = (gatewayName ?? "").toLowerCase();
  return (
    id.includes("saleor.app") ||
    id === "saleor.app" ||
    (name.includes("dummy") && !isLegacyPluginGateway(gatewayId))
  );
}

export function isStripePaymentGateway(gatewayId: string, gatewayName?: string): boolean {
  const id = gatewayId.toLowerCase();
  const name = (gatewayName ?? "").toLowerCase();
  return id.includes("stripe") || name.includes("stripe");
}

export function isTestPaymentGateway(gatewayId: string, gatewayName?: string): boolean {
  return (
    gatewayId === "mirumee.payments.dummy" ||
    isDummyPaymentAppGateway(gatewayId, gatewayName)
  );
}

/** Blocks dummy/test gateways in production builds unless explicitly allowed. */
export function assertProductionPaymentAllowed(gatewayId: string, gatewayName?: string): void {
  if (!import.meta.env.PROD) return;
  if (import.meta.env.VITE_ALLOW_TEST_PAYMENTS === "true") return;
  if (isTestPaymentGateway(gatewayId, gatewayName)) {
    throw new Error(
      "Test payment gateway is disabled in production. Configure Stripe, Razorpay, or another PSP in Saleor Dashboard → Apps → Payment.",
    );
  }
}

export function resolvePaymentGatewayId(
  selectedPaymentId: string,
  gateways: PaymentGatewayOption[],
): string {
  if (selectedPaymentId.startsWith("gateway-")) {
    const gatewayId = selectedPaymentId.slice("gateway-".length);
    if (!gateways.some((g) => g.id === gatewayId)) {
      throw new Error("Selected payment gateway is not available for this checkout.");
    }
    return gatewayId;
  }

  const envGateway = (import.meta.env.VITE_PAYMENT_GATEWAY_ID as string | undefined)?.trim();
  if (envGateway) return envGateway;

  if (gateways.length > 0) return gateways[0].id;

  throw new Error(
    "No payment gateway is configured in Saleor. Enable a payment app on your channel in Saleor Dashboard.",
  );
}

export interface ResolvedCheckoutPayment {
  gatewayId: string;
  gatewayName?: string;
  paymentToken?: string;
  /** True when user picked a saved card/bank (display only); charge still goes through Saleor gateway. */
  usesSavedMethodDisplay: boolean;
}

/**
 * Maps UI selection to the Saleor gateway that will actually be charged.
 * Saved cards in user metadata are NOT a PSP — checkout always uses availablePaymentGateways.
 */
export function resolveCheckoutPayment(
  selectedPaymentId: string,
  gateways: PaymentGatewayOption[],
  savedMethods: SavedPaymentMethod[] = [],
): ResolvedCheckoutPayment {
  if (selectedPaymentId.startsWith("gateway-")) {
    const gatewayId = selectedPaymentId.slice("gateway-".length);
    const gateway = findGateway(gatewayId, gateways);
    if (!gateway) {
      throw new Error("Selected payment gateway is not available on this checkout.");
    }
    assertProductionPaymentAllowed(gatewayId, gateway.name);
    return {
      gatewayId,
      gatewayName: gateway.name,
      usesSavedMethodDisplay: false,
    };
  }

  const saved = savedMethods.find((m) => m.id === selectedPaymentId);
  if (!saved) {
    throw new Error("Select a payment option or Saleor payment gateway.");
  }

  if (!gateways.length) {
    throw new Error(
      "No Saleor payment gateway on this channel. Configure payment in Saleor Dashboard → Channels.",
    );
  }

  const gatewayId = resolvePaymentGatewayId(
    gateways[0] ? `gateway-${gateways[0].id}` : "",
    gateways,
  );
  const gateway = findGateway(gatewayId, gateways);
  assertProductionPaymentAllowed(gatewayId, gateway?.name);

  let paymentToken: string | undefined;
  if (saved.type === "card" && saved.cardLast4 && isLegacyPluginGateway(gatewayId)) {
    paymentToken = saved.cardLast4;
  } else if (!isLegacyPluginGateway(gatewayId)) {
    throw new Error(
      "Saved cards are stored for your convenience only. Select a payment gateway under PAYMENT GATEWAYS to complete checkout (Stripe/Razorpay via Saleor Apps in production).",
    );
  }

  return {
    gatewayId,
    gatewayName: gateway?.name,
    paymentToken,
    usesSavedMethodDisplay: true,
  };
}

export function findGateway(
  gatewayId: string,
  gateways: PaymentGatewayOption[],
): PaymentGatewayOption | undefined {
  return gateways.find((g) => g.id === gatewayId);
}

/** Token for mirumee.payments.dummy — any value works; "dummy" is the Saleor default. */
export function legacyDummyPaymentToken(_cardNumber?: string): string {
  return "dummy";
}

export function buildDummyPaymentAppData(
  eventType: "CHARGE_SUCCESS" | "CHARGE_ACTION_REQUIRED" = "CHARGE_SUCCESS",
) {
  return {
    event: {
      type: eventType,
      includePspReference: true,
    },
  };
}

export interface ChargeCheckoutOptions {
  checkoutId: string;
  gatewayId: string;
  gatewayName?: string;
  amount?: number;
  /** Optional card number for legacy dummy plugin (test cards are accepted as token). */
  paymentToken?: string;
}

async function chargeWithLegacyPlugin({
  checkoutId,
  gatewayId,
  amount,
  paymentToken,
}: ChargeCheckoutOptions): Promise<void> {
  const token =
    gatewayId === "mirumee.payments.dummy"
      ? legacyDummyPaymentToken(paymentToken)
      : paymentToken || "dummy";

  const response = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.CHECKOUT_PAYMENT_CREATE,
    variables: {
      id: checkoutId,
      input: {
        gateway: gatewayId,
        token,
        ...(amount != null && amount > 0 ? { amount } : {}),
      },
    },
  });

  parseTopLevelErrors(response);

  const data = response.data?.data?.checkoutPaymentCreate;
  parseMutationErrors(data?.errors, "Payment could not be created.");

  if (!data?.payment?.id) {
    throw new Error("Payment was not created. Check gateway configuration in Saleor.");
  }
}

async function chargeWithTransactionApi({
  checkoutId,
  gatewayId,
  gatewayName,
  amount,
}: ChargeCheckoutOptions): Promise<void> {
  let gatewayData: Record<string, unknown>;

  if (isDummyPaymentAppGateway(gatewayId, gatewayName)) {
    gatewayData = buildDummyPaymentAppData("CHARGE_SUCCESS");
  } else if (isStripePaymentGateway(gatewayId, gatewayName)) {
    throw new Error(
      "Stripe requires a client-side payment token (Stripe.js). Integrate Stripe Elements or use mirumee.payments.dummy for Saleor sandbox only.",
    );
  } else {
    throw new Error(
      `Payment gateway "${gatewayName || gatewayId}" is not integrated in the storefront. Use a gateway from checkout.availablePaymentGateways.`,
    );
  }

  const initResponse = await axiosInstance.post("", {
    query: GRAPHQL_MUTATIONS.TRANSACTION_INITIALIZE,
    variables: {
      id: checkoutId,
      ...(amount != null && amount > 0 ? { amount } : {}),
      paymentGateway: {
        id: gatewayId,
        data: gatewayData,
      },
    },
  });

  parseTopLevelErrors(initResponse);

  const initData = initResponse.data?.data?.transactionInitialize;
  parseMutationErrors(initData?.errors, "Payment could not be started.");

  const transactionId = initData?.transaction?.id as string | undefined;
  const eventType = initData?.transactionEvent?.type as string | undefined;

  if (!transactionId) {
    throw new Error(
      "Payment gateway did not create a transaction. Install Dummy Payment App or use mirumee.payments.dummy.",
    );
  }

  if (eventType && ACTION_REQUIRED.has(eventType)) {
    const processResponse = await axiosInstance.post("", {
      query: GRAPHQL_MUTATIONS.TRANSACTION_PROCESS,
      variables: {
        id: transactionId,
        data: buildDummyPaymentAppData("CHARGE_SUCCESS"),
      },
    });

    parseTopLevelErrors(processResponse);

    const processData = processResponse.data?.data?.transactionProcess;
    parseMutationErrors(processData?.errors, "Payment could not be completed.");

    const processEventType = processData?.transactionEvent?.type as string | undefined;
    if (processEventType?.includes("FAILURE")) {
      throw new Error(
        processData?.transactionEvent?.message ||
          "Payment was declined. Try another card or payment method.",
      );
    }
  } else if (eventType?.includes("FAILURE")) {
    throw new Error(
      initData?.transactionEvent?.message ||
        "Payment was declined. Try another card or payment method.",
    );
  }
}

/**
 * Records payment on the Saleor checkout before checkoutComplete.
 * Saved cards in user metadata do NOT count — this must run every checkout.
 */
export async function chargeCheckoutBeforeComplete(options: ChargeCheckoutOptions): Promise<void> {
  assertProductionPaymentAllowed(options.gatewayId, options.gatewayName);

  if (isLegacyPluginGateway(options.gatewayId)) {
    await chargeWithLegacyPlugin(options);
    return;
  }

  await chargeWithTransactionApi(options);
}

/** Human-readable note for where funds go (Saleor + PSP configuration). */
export function paymentSettlementHint(gatewayId: string, gatewayName?: string): string {
  if (isTestPaymentGateway(gatewayId, gatewayName)) {
    return "Test mode: no real money moves. Saleor marks the order paid in the database only.";
  }
  if (isStripePaymentGateway(gatewayId, gatewayName)) {
    return "Charges are processed by Stripe; settlement goes to the Stripe account linked in your Saleor payment app.";
  }
  return `Payment is processed by Saleor through gateway "${gatewayName || gatewayId}". Funds settle to the merchant account configured in Saleor Dashboard for that app.`;
}

export function formatCheckoutPaymentError(message: string, code?: string): string {
  if (code === "CHECKOUT_NOT_FULLY_PAID") {
    return "Checkout is not fully paid. Payment must be recorded on Saleor before placing the order.";
  }
  return message;
}
