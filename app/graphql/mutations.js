import { gql } from "graphql-request";

export const CREATE_SUBSCRIPTION = gql`
  mutation {
    appSubscriptionCreate(
      name: "Super Duper Capped Pricing Plan",
      returnUrl: "http://super-duper.shopifyapps.com",
      lineItems: [
        {
          plan: {
            appUsagePricingDetails: {
              terms: "$1 for 100 emails",
              cappedAmount: {
                amount: 20.00,
                currencyCode: USD
              }
            }
          }
        },
        {
          plan: {
            appRecurringPricingDetails: {
              price: {
                amount: 10.00,
                currencyCode: USD
              }
            }
          }
        }
      ]
    ) {
      userErrors {
        field
        message
      }
      confirmationUrl
      appSubscription {
        id
        lineItems {
          id
          plan {
            pricingDetails {
              __typename
            }
          }
        }
      }
    }
  }
`;
s
