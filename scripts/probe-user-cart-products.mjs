/**
 * Reproduce user's 2 vs 3 cart: Paul's Balance 420, Dark Polygon Tee, Reversed Monotype Tee
 */
const API = process.env.SALEOR_GRAPHQL_URL || "http://10.9.1.32/api/graphql/";
const CHANNEL = process.env.SALEOR_CHANNEL || "default-channel";

const TARGET_NAMES = [
  "Paul's Balance 420",
  "Dark Polygon Tee",
  "Reversed Monotype Tee",
];

async function gql(query, variables = {}) {
  const res = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join("; "));
  return json.data;
}

const FIELDS = `
  id token voucherCode discountName
  discount { amount currency }
  subtotalPrice { gross { amount } }
  lines {
    id quantity
    undiscountedTotalPrice { amount }
    totalPrice { gross { amount } }
    variant { id name product { name } }
  }
`;

function printCheckout(checkout, label) {
  console.log(`\n=== ${label} ===`);
  console.log("voucherCode:", checkout.voucherCode);
  console.log("discountName:", checkout.discountName);
  console.log("checkout.discount:", checkout.discount?.amount ?? 0);
  console.log("subtotal:", checkout.subtotalPrice?.gross?.amount);
  for (const line of checkout.lines) {
    const u = line.undiscountedTotalPrice?.amount;
    const g = line.totalPrice?.gross?.amount;
    const pct = u > 0 ? (((u - g) / u) * 100).toFixed(1) : "0";
    console.log(
      `  ${line.variant.product.name} / ${line.variant.name}: undisc=${u} gross=${g} (${pct}% off)`,
    );
  }
}

async function main() {
  const searchData = await gql(
    `query($channel: String!, $search: String!) {
      products(first: 5, channel: $channel, filter: { search: $search }) {
        edges { node { name variants { id name pricing { price { gross { amount } } } } } }
      }
    }`,
    { channel: CHANNEL, search: "Paul" },
  );

  const allProducts = await gql(
    `query($channel: String!) {
      products(first: 100, channel: $channel) {
        edges {
          node {
            name
            variants { id name pricing { price { gross { amount } } } }
          }
        }
      }
    }`,
    { channel: CHANNEL },
  );

  const variantPick = [
    { product: "Paul's Balance 420", variantName: "45" },
    { product: "Dark Polygon Tee", variantName: "L" },
    { product: "Reversed Monotype Tee", variantName: "XXL" },
  ];

  const variants = [];
  for (const pick of variantPick) {
    const edge = allProducts.products.edges.find((e) => e.node.name === pick.product);
    if (!edge) {
      console.warn("Not found:", pick.product);
      continue;
    }
    const v =
      edge.node.variants?.find((x) => x.name === pick.variantName) ?? edge.node.variants?.[0];
    if (v)
      variants.push({
        product: edge.node.name,
        variantId: v.id,
        variantName: v.name,
        listPrice: v.pricing?.price?.gross?.amount,
      });
  }

  console.log("Found variants:", variants);

  const create = await gql(
    `mutation($ch: String!) {
      checkoutCreate(input: { channel: $ch, lines: [] }) {
        checkout { id ${FIELDS} }
        errors { message }
      }
    }`,
    { ch: CHANNEL },
  );
  let checkout = create.checkoutCreate.checkout;
  const checkoutId = checkout.id;

  for (let i = 0; i < variants.length; i++) {
    const v = variants[i];
    const add = await gql(
      `mutation($id: ID!, $lines: [CheckoutLineInput!]!) {
        checkoutLinesAdd(id: $id, lines: $lines) {
          checkout { ${FIELDS} }
          errors { message code }
        }
      }`,
      { id: checkoutId, lines: [{ variantId: v.variantId, quantity: 1 }] },
    );
    if (add.checkoutLinesAdd.errors?.length) console.error(add.checkoutLinesAdd.errors);
    checkout = add.checkoutLinesAdd.checkout;
    printCheckout(checkout, `After ${i + 1} item (like frontend): ${v.product} / ${v.variantName}`);
  }

  // Promotions / sales introspection
  try {
    const promos = await gql(`query { promotions(first: 20) { edges { node { name type } } } }`);
    console.log("\n=== Promotions ===", JSON.stringify(promos, null, 2));
  } catch (e) {
    console.log("\nPromotions query:", e.message);
  }

  try {
    const vouchers = await gql(`query { vouchers(first: 20) { edges { node { name code discountValueType discountValue } } } }`);
    console.log("\n=== Vouchers ===", JSON.stringify(vouchers, null, 2));
  } catch (e) {
    console.log("\nVouchers:", e.message);
  }
}

main().catch(console.error);
