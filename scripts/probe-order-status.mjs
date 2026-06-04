const API = "http://10.9.1.32/api/graphql/";

async function gql(query, variables, token) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(API, {
    method: "POST",
    headers,
    body: JSON.stringify({ query, variables }),
  });
  return res.json();
}

async function main() {
  const intro = await gql(`{
    __type(name: "OrderLine") {
      fields { name }
    }
  }`);
  const lineFields = intro.data?.__type?.fields?.map((f) => f.name) ?? [];
  console.log("OrderLine fields (fulfill/qty):", lineFields.filter((n) => /fulfil|quant|status/i.test(n)).join(", "));

  const orderFields = await gql(`{
    __type(name: "Order") {
      fields { name }
    }
  }`);
  const oFields = orderFields.data?.__type?.fields?.map((f) => f.name) ?? [];
  console.log("Order fields:", oFields.filter((n) => /fulfil|status|delivery/i.test(n)).join(", "));
}

main().catch(console.error);
