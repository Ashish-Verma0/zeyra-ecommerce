/** Shared Saleor checkout fields for cart pricing, coupons, and line items. */
export const CHECKOUT_SELECTION = `
  id
  token
  voucherCode
  discountName
  discount {
    amount
    currency
  }
  subtotalPrice {
    gross {
      amount
      currency
    }
    net {
      amount
      currency
    }
    tax {
      amount
      currency
    }
  }
  totalPrice {
    gross {
      amount
      currency
    }
    net {
      amount
      currency
    }
    tax {
      amount
      currency
    }
  }
  email
  shippingAddress {
    id
    firstName
    lastName
    streetAddress1
    streetAddress2
    city
    postalCode
    countryArea
    phone
    country {
      code
    }
  }
  billingAddress {
    id
    country {
      code
    }
  }
  availablePaymentGateways {
    id
    name
    currencies
  }
  deliveryMethod {
    __typename
    ... on ShippingMethod {
      id
      name
    }
  }
  shippingMethods {
    id
    name
    price {
      amount
      currency
    }
  }
  shippingPrice {
    gross {
      amount
      currency
    }
  }
  lines {
    id
    quantity
    undiscountedTotalPrice {
      amount
      currency
    }
    totalPrice {
      gross {
        amount
        currency
      }
    }
    variant {
      id
      name
      sku
      product {
        id
        name
        category {
          id
        }
        thumbnail {
          url
          alt
        }
      }
      pricing {
        price {
          gross {
            amount
            currency
          }
        }
      }
    }
  }
`;

export const CHECKOUT_ERROR_SELECTION = `
  errors {
    field
    message
    code
  }
`;
