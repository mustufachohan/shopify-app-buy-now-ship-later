import { json } from "@remix-run/react";

export const subscription = async (prisma) => {
  const session = await prisma?.session?.findFirst();
  const { shop, limitOfOrders, accessToken } = session;

  const plan = await prisma.plan.findFirst({
    where: { userId: session?.id },
  });

  if (!plan) {
    throw new Error("No subscription plan found for this user.");
  }

  const {
    name,
    price,
    realPrice,
    limit,
    extraCharge,
    description,
    extraFee,
    userId,
  } = plan;

  if(name === "Enterprise"){

    return null
  }
  const numericRealPrice = Number(realPrice);
  const numericLimit = Number(limit);
  const numericExtraCharge = Number(extraCharge.replace(/[^0-9.]/g, ""));

  let cappedAmount = numericRealPrice;
  let terms = description;

  if (limitOfOrders > numericLimit) {
    const extraOrders = limitOfOrders - numericLimit;
    const extraAmount = extraOrders * numericExtraCharge;
    cappedAmount += extraAmount;

    terms += ` + ${extraOrders} extra orders at $${numericExtraCharge} each`;
  }
  try {
    const getCurrentApp = `
   query {
  currentAppInstallation {
    id
  }
} `;

    const subscriptionRes = await fetch(
      `https://${shop}/admin/api/2024-10/graphql.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Access-Token": accessToken,
        },
        body: JSON.stringify({ query: getCurrentApp }),
      },
    );

    const subscriptionData = await subscriptionRes.json();
    const responseData = subscriptionData;
    const installAppId = responseData.data.currentAppInstallation.id;

    if (installAppId) {
      const getActiveSubscription = `
      query GetActiveSubscriptions {
  appInstallation(id: "${installAppId}") {
    activeSubscriptions {
      id
      name
      status
      createdAt
      currentPeriodEnd
      lineItems {
      id
        plan {
          pricingDetails {
            ...on AppRecurringPricing {
              interval
              price {
                amount
                currencyCode
              }
            }
            ...on AppUsagePricing {
              terms
              cappedAmount {
                amount
                currencyCode
              }
              balanceUsed {
                amount
                currencyCode
              }
            }
          }
        }
      }
    }
  }
}
      `;
      const usageRess = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify({ query: getActiveSubscription }),
        },
      );
      const data = await usageRess.json();
      console.log(JSON.stringify(data, null, 2), "data");
      const id =
        data?.data?.appInstallation?.activeSubscriptions[0].lineItems?.[1]?.id;
      console.log(id, "id");

      const usageMutation = `
        mutation {
          appUsageRecordCreate(
            subscriptionLineItemId: "${id}",
            description: "${name} ${limitOfOrders} orders",
            price: {
              amount: "${numericExtraCharge}",
              currencyCode: USD
            }
          ) {
            userErrors {
              field
              message
            }
            appUsageRecord {
              id
            }
          }
        }
      `;

      const usageRes = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify({ query: usageMutation }),
        },
      );

      const usageData = await usageRes.json();
      console.log(JSON.stringify(usageData, null, 2), "usageData");

      const usageErrors = usageData?.data?.appUsageRecordCreate?.userErrors;

      if (usageErrors?.length) {
        console.warn("Usage Record Creation Errors:", usageErrors);
      }

      return json({
        confirmationUrl: responseData.confirmationUrl,
      });
    } else {
      console.error("Subscription Error:", responseData?.userErrors);
      return new Response(
        JSON.stringify({
          error: "Subscription creation failed.",
          details: responseData?.userErrors || "Unknown error occurred.",
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }
  } catch (error) {
    return json({ error: error.message }, { status: 500 });
  }
};


