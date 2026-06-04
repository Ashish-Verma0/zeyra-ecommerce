const query = `query UserOrders($first: Int!) {
  me {
    orders(first: $first) {
      edges {
        node {
          id
          number
          created
          status
          total { gross { amount currency } }
          lines {
            id
            quantity
            unitPrice { gross { amount currency } }
            undiscountedUnitPrice { gross { amount currency } }
            thumbnail(size: 256) { url }
            variant {
              id
              name
              sku
              product {
                name
                category { name }
                thumbnail(size: 256) { url }
              }
            }
          }
        }
      }
    }
  }
}`;

const res = await fetch("http://10.9.1.32/api/graphql/", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ query, variables: { first: 2 } }),
});
const data = await res.json();
console.log(res.status, data.errors ? JSON.stringify(data.errors, null, 2) : "OK", data.data?.me?.orders?.edges?.length ?? 0);
