import { json } from "@remix-run/node";
import { request, gql } from "graphql-request";

const SHOPIFY_GRAPHQL_ENDPOINT = "https://yourshop.myshopify.com/admin/api/2023-10/graphql.json";
const ACCESS_TOKEN = "your-access-token";

const CREATE_SUBSCRIPTION = gql`
  mutation CreateSubscription(
    $planName: String!,
    $returnUrl: URL!,
    $terms: String!,
    $cappedAmount: Decimal!,
    $price: Decimal!
  ) {
    appSubscriptionCreate(
      name: $planName,
      returnUrl: $returnUrl,
      lineItems: [
        {
          plan: {
            appUsagePricingDetails: {
              terms: $terms,
              cappedAmount: { amount: $cappedAmount, currencyCode: USD }
            }
          }
        },
        {
          plan: {
            appRecurringPricingDetails: {
              price: { amount: $price, currencyCode: USD }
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
    }
  }
`;

export const action = async ({ request }) => {
  const formData = await request.formData();
  const selectedPlan = formData.get("plan");

  const plans = {
    basic: { name: "Basic Plan", price: 10.00, cappedAmount: 20.00, terms: "$1 for 100 orders" },
    pro: { name: "Pro Plan", price: 50.00, cappedAmount: 100.00, terms: "$5 for 500 orders" },
    unlimited: { name: "Unlimited Plan", price: 100.00, cappedAmount: 200.00, terms: "$10 for unlimited orders" },
  };

  if (!plans[selectedPlan]) {
    return json({ error: "Invalid plan selected" }, { status: 400 });
  }

  const { name, price, cappedAmount, terms } = plans[selectedPlan];

  try {
    const response = await request(
      SHOPIFY_GRAPHQL_ENDPOINT,
      CREATE_SUBSCRIPTION,
      {
        planName: name,
        returnUrl: new URL("https://your-shopify-app.com/success"),
        terms: terms,
        cappedAmount: cappedAmount,
        price: price,
      },
      {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      }
    );

    // Agar error hai to return karein
    if (response.appSubscriptionCreate.userErrors.length > 0) {
      return json({ error: response.appSubscriptionCreate.userErrors }, { status: 400 });
    }

    // `confirmationUrl` frontend tak send karein
    return json({ confirmationUrl: response.appSubscriptionCreate.confirmationUrl });
  } catch (error) {
    return json({ error: error.message }, { status: 500 });
  }
};
