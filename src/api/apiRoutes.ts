import { GRAPHQL_HTTP_URL } from "@/config/saleorEnv";
import { CHECKOUT_ERROR_SELECTION, CHECKOUT_SELECTION } from "@/api/checkoutFields";
import { getStorefrontOrigin } from "@/utils/frontendOrigin";

const BASE_URL = GRAPHQL_HTTP_URL;

/** Saleor channel slug — required for account notifications when multiple channels exist. */
export const SALEOR_CHANNEL =
  (import.meta.env.VITE_SALEOR_CHANNEL as string | undefined) || "default-channel";

export function getAccountConfirmRedirectUrl(): string {
  const fromEnv = import.meta.env.VITE_ACCOUNT_CONFIRM_REDIRECT_URL as string | undefined;
  if (fromEnv?.trim()) {
    return fromEnv.trim();
  }
  const origin = getStorefrontOrigin();
  return origin ? `${origin}/account/confirm` : "";
}

export function getPasswordResetRedirectUrl(): string {
  const fromEnv = import.meta.env.VITE_PASSWORD_RESET_REDIRECT_URL as string | undefined;
  if (fromEnv?.trim()) {
    return fromEnv.trim();
  }
  const origin = getStorefrontOrigin();
  return origin ? `${origin}/reset-password` : "";
}

export const API_ROUTES = {
  GRAPHQL: BASE_URL,
} as const;

export const GRAPHQL_MUTATIONS = {
  TOKEN_CREATE: `
    mutation TokenCreate($email: String!, $password: String!) {
      tokenCreate(email: $email, password: $password) {
        token
        refreshToken
        csrfToken
        errors {
          field
          message
          code
        }
      }
    }
  `,
  TOKEN_REFRESH: `
    mutation TokenRefresh($refreshToken: String!) {
      tokenRefresh(refreshToken: $refreshToken) {
        token
        errors {
          field
          message
        }
      }
    }
  `,
  ACCOUNT_REGISTER: `
    mutation AccountRegister($input: AccountRegisterInput!) {
      accountRegister(input: $input) {
        requiresConfirmation
        errors {
          field
          message
          code
        }
        user {
          id
          email
          isActive
        }
      }
    }
  `,
  CONFIRM_ACCOUNT: `
    mutation ConfirmAccount($email: String!, $token: String!) {
      confirmAccount(email: $email, token: $token) {
        errors {
          field
          message
          code
        }
        user {
          id
          email
          isActive
        }
      }
    }
  `,
  REQUEST_PASSWORD_RESET: `
    mutation RequestPasswordReset($email: String!, $redirectUrl: String!, $channel: String) {
      requestPasswordReset(email: $email, redirectUrl: $redirectUrl, channel: $channel) {
        errors {
          field
          message
          code
        }
      }
    }
  `,
  SET_PASSWORD: `
    mutation SetPassword($email: String!, $token: String!, $password: String!) {
      setPassword(email: $email, token: $token, password: $password) {
        token
        refreshToken
        csrfToken
        errors {
          field
          message
          code
        }
      }
    }
  `,
  CHECKOUT_CREATE: `
    mutation CheckoutCreate($input: CheckoutCreateInput!) {
      checkoutCreate(input: $input) {
        checkout {
          ${CHECKOUT_SELECTION}
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  CHECKOUT_LINES_ADD: `
    mutation CheckoutLinesAdd($id: ID!, $lines: [CheckoutLineInput!]!) {
      checkoutLinesAdd(id: $id, lines: $lines) {
        checkout {
          ${CHECKOUT_SELECTION}
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  CHECKOUT_LINES_UPDATE: `
    mutation CheckoutLinesUpdate($id: ID!, $lines: [CheckoutLineUpdateInput!]!) {
      checkoutLinesUpdate(id: $id, lines: $lines) {
        checkout {
          ${CHECKOUT_SELECTION}
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  CHECKOUT_LINE_DELETE: `
    mutation CheckoutLineDelete($id: ID!, $lineId: ID!) {
      checkoutLineDelete(id: $id, lineId: $lineId) {
        checkout {
          ${CHECKOUT_SELECTION}
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  CHECKOUT_ADD_PROMO_CODE: `
    mutation CheckoutAddPromoCode($id: ID!, $promoCode: String!) {
      checkoutAddPromoCode(id: $id, promoCode: $promoCode) {
        checkout {
          ${CHECKOUT_SELECTION}
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  CHECKOUT_REMOVE_PROMO_CODE: `
    mutation CheckoutRemovePromoCode($id: ID!, $promoCode: String!) {
      checkoutRemovePromoCode(id: $id, promoCode: $promoCode) {
        checkout {
          ${CHECKOUT_SELECTION}
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  CHECKOUT_CUSTOMER_ATTACH: `
    mutation CheckoutCustomerAttach($id: ID!) {
      checkoutCustomerAttach(id: $id) {
        checkout {
          id
          token
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  CHECKOUT_SHIPPING_ADDRESS_UPDATE: `
    mutation CheckoutShippingAddressUpdate($id: ID!, $shippingAddress: AddressInput!) {
      checkoutShippingAddressUpdate(id: $id, shippingAddress: $shippingAddress) {
        checkout {
          ${CHECKOUT_SELECTION}
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  CHECKOUT_DELIVERY_METHOD_UPDATE: `
    mutation CheckoutDeliveryMethodUpdate($id: ID!, $deliveryMethodId: ID!) {
      checkoutDeliveryMethodUpdate(id: $id, deliveryMethodId: $deliveryMethodId) {
        checkout {
          ${CHECKOUT_SELECTION}
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  ACCOUNT_UPDATE: `
    mutation AccountUpdate($input: AccountInput!) {
      accountUpdate(input: $input) {
        user {
          id
          email
          firstName
          lastName
          metadata {
            key
            value
          }
        }
        errors {
          field
          message
          code
        }
      }
    }
  `,
  PASSWORD_CHANGE: `
    mutation PasswordChange($oldPassword: String!, $newPassword: String!) {
      passwordChange(oldPassword: $oldPassword, newPassword: $newPassword) {
        user {
          id
          email
          firstName
          lastName
        }
        errors {
          field
          message
          code
        }
      }
    }
  `,
  TOKENS_DEACTIVATE_ALL: `
    mutation TokensDeactivateAll {
      tokensDeactivateAll {
        errors {
          field
          message
          code
        }
      }
    }
  `,
  ACCOUNT_ADDRESS_CREATE: `
    mutation AccountAddressCreate($input: AddressInput!, $type: AddressTypeEnum) {
      accountAddressCreate(input: $input, type: $type) {
        address {
          id
          firstName
          lastName
          streetAddress1
          streetAddress2
          city
          postalCode
          countryArea
          phone
          isDefaultShippingAddress
          isDefaultBillingAddress
          country { code country }
        }
        errors { field message code }
      }
    }
  `,
  ACCOUNT_ADDRESS_UPDATE: `
    mutation AccountAddressUpdate($id: ID!, $input: AddressInput!) {
      accountAddressUpdate(id: $id, input: $input) {
        address {
          id
          firstName
          lastName
          streetAddress1
          streetAddress2
          city
          postalCode
          countryArea
          phone
          isDefaultShippingAddress
          isDefaultBillingAddress
          country { code country }
        }
        errors { field message code }
      }
    }
  `,
  ACCOUNT_ADDRESS_DELETE: `
    mutation AccountAddressDelete($id: ID!) {
      accountAddressDelete(id: $id) {
        address { id }
        errors { field message code }
      }
    }
  `,
  ACCOUNT_SET_DEFAULT_ADDRESS: `
    mutation AccountSetDefaultAddress($id: ID!, $type: AddressTypeEnum!) {
      accountSetDefaultAddress(id: $id, type: $type) {
        user { id }
        errors { field message code }
      }
    }
  `,
  CHECKOUT_BILLING_ADDRESS_UPDATE: `
    mutation CheckoutBillingAddressUpdate($id: ID!, $billingAddress: AddressInput!) {
      checkoutBillingAddressUpdate(id: $id, billingAddress: $billingAddress) {
        checkout {
          ${CHECKOUT_SELECTION}
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  CHECKOUT_EMAIL_UPDATE: `
    mutation CheckoutEmailUpdate($id: ID!, $email: String!) {
      checkoutEmailUpdate(id: $id, email: $email) {
        checkout {
          ${CHECKOUT_SELECTION}
        }
        ${CHECKOUT_ERROR_SELECTION}
      }
    }
  `,
  CHECKOUT_COMPLETE: `
    mutation CheckoutComplete($id: ID!) {
      checkoutComplete(id: $id) {
        order {
          id
          number
          paymentStatus
        }
        confirmationNeeded
        errors { field message code }
      }
    }
  `,
  CHECKOUT_PAYMENT_CREATE: `
    mutation CheckoutPaymentCreate($id: ID!, $input: PaymentInput!) {
      checkoutPaymentCreate(id: $id, input: $input) {
        payment {
          id
          chargeStatus
        }
        checkout {
          id
          chargeStatus
        }
        errors { field message code }
      }
    }
  `,
  TRANSACTION_INITIALIZE: `
    mutation TransactionInitialize(
      $id: ID!
      $paymentGateway: PaymentGatewayToInitialize!
      $action: TransactionFlowStrategyEnum
      $amount: PositiveDecimal
    ) {
      transactionInitialize(
        id: $id
        paymentGateway: $paymentGateway
        action: $action
        amount: $amount
      ) {
        transaction {
          id
        }
        transactionEvent {
          id
          type
          message
        }
        data
        errors { field message code }
      }
    }
  `,
  TRANSACTION_PROCESS: `
    mutation TransactionProcess($id: ID!, $data: JSON) {
      transactionProcess(id: $id, data: $data) {
        transaction {
          id
        }
        transactionEvent {
          id
          type
          message
        }
        data
        errors { field message code }
      }
    }
  `,
} as const;

/** User metadata key for cross-device wishlist sync (Saleor `me.metadata`). */
export const WISHLIST_METADATA_KEY = "wishlist_items";
/** User metadata key for cross-device cart sync (Saleor `me.metadata`). */
export const ACTIVE_CHECKOUT_METADATA_KEY = "active_checkout_id";
export const PAYMENT_METHODS_METADATA_KEY = "saved_payment_methods";
export const WALLET_BALANCE_METADATA_KEY = "wallet_balance";
export const WALLET_CURRENCY_METADATA_KEY = "wallet_currency";

export const GRAPHQL_QUERIES = {
  USER_PROFILE: `
    query UserProfile {
      me {
        id
        email
        firstName
        lastName
        isStaff
        isActive
        metadata {
          key
          value
        }
      }
    }
  `,
  USER_SHOP_SYNC: `
    query UserShopSync($channel: String!, $first: Int!) {
      me {
        id
        metadata {
          key
          value
        }
        checkouts(channel: $channel, first: $first) {
          edges {
            node {
              id
              token
              updatedAt
              lines {
                id
              }
            }
          }
        }
      }
    }
  `,
  USER_ADDRESSES: `
    query UserAddresses {
      me {
        id
        addresses {
          id
          firstName
          lastName
          streetAddress1
          streetAddress2
          city
          postalCode
          countryArea
          phone
          isDefaultShippingAddress
          isDefaultBillingAddress
          country { code country }
        }
      }
    }
  `,
  USER_ORDERS: `
    query UserOrders($first: Int!) {
      me {
        id
        email
        orders(first: $first) {
          edges {
            node {
              id
              number
              created
              status
              total {
                gross {
                  amount
                  currency
                }
              }
              lines {
                id
                quantity
                quantityFulfilled
                quantityToFulfill
                unitPrice {
                  gross {
                    amount
                    currency
                  }
                }
                undiscountedUnitPrice {
                  gross {
                    amount
                    currency
                  }
                }
                thumbnail(size: 256) {
                  url
                }
                variant {
                  id
                  name
                  sku
                  product {
                    name
                    category {
                      name
                    }
                    thumbnail(size: 256) {
                      url
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  `,
  USER_ORDER_DETAIL: `
    query UserOrderDetail($first: Int!) {
      me {
        id
        email
        orders(first: $first) {
          edges {
            node {
              id
              number
              created
              status
              paymentStatus
              discountName
              voucherCode
              metadata {
                key
                value
              }
              subtotal {
                gross {
                  amount
                  currency
                }
                tax {
                  amount
                  currency
                }
              }
              shippingPrice {
                gross {
                  amount
                  currency
                }
                tax {
                  amount
                  currency
                }
              }
              total {
                gross {
                  amount
                  currency
                }
                tax {
                  amount
                  currency
                }
              }
              shippingMethodName
              lines {
                id
                quantity
                quantityFulfilled
                quantityToFulfill
                unitPrice {
                  gross {
                    amount
                    currency
                  }
                }
                undiscountedUnitPrice {
                  gross {
                    amount
                    currency
                  }
                }
                thumbnail(size: 256) {
                  url
                }
                variant {
                  id
                  name
                  sku
                  attributes {
                    attribute {
                      id
                      name
                      slug
                      inputType
                    }
                    values {
                      id
                      name
                      slug
                      value
                    }
                  }
                  product {
                    name
                    slug
                    category {
                      name
                    }
                    thumbnail(size: 256) {
                      url
                    }
                  }
                }
              }
              fulfillments {
                trackingNumber
              }
              shippingAddress {
                firstName
                lastName
                streetAddress1
                streetAddress2
                city
                countryArea
                postalCode
                phone
                country {
                  code
                  country
                }
              }
            }
          }
        }
      }
    }
  `,
  CHECKOUT: `
    query Checkout($id: ID!) {
      checkout(id: $id) {
        ${CHECKOUT_SELECTION}
      }
    }
  `,
  VOUCHERS: `
    query StorefrontVouchers($channel: String!, $first: Int!) {
      vouchers(channel: $channel, first: $first) {
        edges {
          node {
            id
            name
            code
            type
            onlyForStaff
            startDate
            endDate
            discountValueType
            discountValue
            currency
            usageLimit
            used
            minSpent {
              amount
              currency
            }
            codes(first: 30) {
              edges {
                node {
                  code
                  isActive
                }
              }
            }
            products(first: 100) {
              edges {
                node {
                  id
                  name
                }
              }
            }
            variants(first: 100) {
              edges {
                node {
                  id
                  product {
                    id
                  }
                }
              }
            }
            categories(first: 50) {
              edges {
                node {
                  id
                  name
                }
              }
            }
          }
        }
      }
    }
  `,
  CATEGORIES: `
    query Categories($first: Int!, $childrenFirst: Int!) {
      categories(first: $first) {
        edges {
          node {
            id
            name
            slug
            description
            children(first: $childrenFirst) {
              edges {
                node {
                  id
                  name
                  slug
                  description
                }
              }
            }
          }
        }
      }
    }
  `,
  CATEGORIES_PAGE: `
    query CategoriesPage($first: Int!, $after: String) {
      categories(first: $first, after: $after) {
        pageInfo {
          hasNextPage
          endCursor
        }
        edges {
          node {
            id
            name
            slug
            description
          }
        }
      }
    }
  `,
  CATEGORY_BY_SLUG: `
    query CategoryBySlug($slug: String!) {
      category(slug: $slug) {
        id
        name
        slug
        description
      }
    }
  `,
  CATEGORY_WITH_PRODUCTS: `
    query CategoryWithProducts($categoryId: ID!, $first: Int!, $channel: String!, $after: String, $sortBy: ProductOrder) {
      category(id: $categoryId) {
        id
        name
        slug
        description
        products(first: $first, after: $after, channel: $channel, sortBy: $sortBy) {
          edges {
            cursor
            node {
              id
              name
              slug
              description
              thumbnail {
                url
                alt
              }
              media {
                id
                url
                alt
              }
              pricing {
                priceRange {
                  start {
                    gross {
                      amount
                      currency
                    }
                  }
                }
              }
              attributes {
                attribute {
                  id
                  name
                  slug
                  inputType
                }
                values {
                  id
                  name
                  slug
                  value
                }
              }
            }
          }
          pageInfo {
            hasNextPage
            hasPreviousPage
            startCursor
            endCursor
          }
          totalCount
        }
      }
    }
  `,
  PRODUCT_DETAIL_BY_SLUG: `
    query GetProductDetailBySlug($slug: String!, $channel: String!) {
      product(slug: $slug, channel: $channel) {
        id
        name
        slug
        description
        category {
          id
          name
          slug
        }
        productType {
          id
          name
          slug
        }
        pricing {
          priceRange {
            start {
              gross {
                amount
                currency
              }
            }
            stop {
              gross {
                amount
                currency
              }
            }
          }
          onSale
        }
        variants {
          id
          name
          sku
          pricing {
            price {
              gross {
                amount
                currency
              }
            }
          }
          attributes {
            attribute {
              id
              name
              slug
              inputType
            }
            values {
              id
              name
              slug
              value
            }
          }
        }
        media {
          id
          url
          alt
        }
        thumbnail {
          url
          alt
        }
        attributes {
          attribute {
            id
            name
            slug
            inputType
          }
          values {
            id
            name
            slug
            value
          }
        }
        metadata {
          key
          value
        }
        rating
        reviewsCount: metafield(key: "reviews_count")
      }
    }
  `,
  PRODUCT_DETAIL: `
    query GetProductDetail($id: ID!, $channel: String) {
      product(id: $id, channel: $channel) {
        id
        name
        slug
        description
        category {
          id
          name
          slug
        }
        productType {
          id
          name
          slug
        }
        pricing {
          priceRange {
            start {
              gross {
                amount
                currency
              }
            }
            stop {
              gross {
                amount
                currency
              }
            }
          }
          onSale
        }
        variants {
          id
          name
          sku
          pricing {
            price {
              gross {
                amount
                currency
              }
            }
          }
          attributes {
            attribute {
              id
              name
              slug
              inputType
            }
            values {
              id
              name
              slug
              value
            }
          }
        }
        media {
          id
          url
          alt
        }
        thumbnail {
          url
          alt
        }
        attributes {
          attribute {
            id
            name
            slug
            inputType
          }
          values {
            id
            name
            slug
            value
          }
        }
        metadata {
          key
          value
        }
        rating
        reviewsCount: metafield(key: "reviews_count")
      }
    }
  `,
  PRODUCT_REVIEW_SUMMARY: `
    query ProductReviewSummary($productId: ID!) {
      productReviewSummary(productId: $productId) {
        averageRating
        reviewCount
        ratingDistribution {
          star
          count
        }
      }
    }
  `,
  PRODUCT_REVIEWS: `
    query ProductReviews($productId: ID!, $first: Int!, $after: String) {
      productReviews(productId: $productId, first: $first, after: $after) {
        totalCount
        edges {
          node {
            id
            rating
            title
            body
            authorName
            city
            createdAt
          }
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  `,
} as const;

