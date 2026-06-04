/**
 * Saleor checkout pricing probe — 2 vs 3 lines, voucher/discount fields.
 * Run: node scripts/probe-checkout-pricing.mjs
 */
const API = process.env.SALEOR_GRAPHQL_URL || "http://10.9.1.32/api/graphql/";
const CHANNEL = process.env.SALEOR_CHANNEL || "default-channel";

async function gql(query, variables = {}) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors.map((e) => e.message).join("; "));
  }
  return json.data;
}

function summarizeCheckout(checkout, label) {
  const lines = checkout?.lines ?? [];
  console.log(`\n=== ${label} (${lines.length} lines) ===`);
  console.log("voucherCode:", checkout?.voucherCode ?? null);
  console.log("discountName:", checkout?.discountName ?? null);
  console.log("discount:", checkout?.discount?.amount ?? 0);
  console.log("subtotalPrice.gross:", checkout?.subtotalPrice?.gross?.amount);
  console.log("totalPrice.gross:", checkout?.totalPrice?.gross?.amount);
  let totalMrp = 0;
  let linesTotal = 0;
  for (const line of lines) {
    const und = line.undiscountedTotalPrice?.amount ?? 0;
    const gross = line.totalPrice?.gross?.amount ?? 0;
    totalMrp += und;
    linesTotal += gross;
    console.log(
      `  line ${line.id.slice(-6)} qty=${line.quantity} undiscounted=${und} totalGross=${gross} diff=${und - gross}`,
    );
  }
  console.log("sum undiscounted (MRP):", totalMrp);
  console.log("sum line gross:", linesTotal);
  console.log("catalogue savings (MRP - gross):", Math.max(0, totalMrp - linesTotal));
}

const CHECKOUT_FIELDS = `
  id
  token
  voucherCode
  discountName
  discount { amount currency }
  subtotalPrice { gross { amount currency } }
  totalPrice { gross { amount currency } }
  lines {
    id
    quantity
    undiscountedTotalPrice { amount currency }
    totalPrice { gross { amount currency } }
    variant { id name product { name } }
  }
`;

async function main() {
  console.log("API:", API, "channel:", CHANNEL);

  const productsData = await gql(`
    query($channel: String!) {
      products(first: 30, channel: $channel) {
        edges {
          node {
            name
            pricing { onSale priceRange { start { gross { amount } } } }
            variants {
              id
              name
              pricing { price { gross { amount } } }
            }
          }
        }
      }
    }
  `, { channel: CHANNEL });

  const variantIds = [];
  const onSale = [];
  for (const edge of productsData.products.edges) {
    const v = edge.node.variants?.[0];
    if (!v?.id) continue;
    const entry = { id: v.id, product: edge.node.name, onSale: edge.node.pricing?.onSale };
    if (entry.onSale) onSale.push(entry);
    if (variantIds.length < 3) variantIds.push(entry);
  }
  console.log("On-sale products in sample:", onSale.length, onSale.map((p) => p.product).join(", ") || "(none)");
  const testVariants =
    onSale.length >= 3 ? onSale.slice(0, 3) : variantIds.length >= 3 ? variantIds : [];
  if (testVariants.length < 3) {
    console.error("Need at least 3 variants; found", testVariants.length);
    process.exit(1);
  }
  console.log(
    "Using variants:",
    testVariants.map((v) => `${v.product}${v.onSale ? " (on sale)" : ""}`).join(", "),
  );

  const createData = await gql(`
    mutation($channel: String!) {
      checkoutCreate(input: { channel: $channel, lines: [] }) {
        checkout { ${CHECKOUT_FIELDS} }
        errors { message code }
      }
    }
  `, { channel: CHANNEL });

  const errs = createData.checkoutCreate.errors;
  if (errs?.length) throw new Error(JSON.stringify(errs));

  let checkout = createData.checkoutCreate.checkout;
  const checkoutId = checkout.id;

  for (let i = 0; i < testVariants.length; i++) {
    const v = testVariants[i];
    const addData = await gql(`
      mutation($id: ID!, $lines: [CheckoutLineInput!]!) {
        checkoutLinesAdd(id: $id, lines: $lines) {
          checkout { ${CHECKOUT_FIELDS} }
          errors { message code }
        }
      }
    `, { id: checkoutId, lines: [{ variantId: v.id, quantity: 1 }] });

    const addErrs = addData.checkoutLinesAdd.errors;
    if (addErrs?.length) throw new Error(JSON.stringify(addErrs));
    checkout = addData.checkoutLinesAdd.checkout;
    summarizeCheckout(checkout, `After adding: ${v.product}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
