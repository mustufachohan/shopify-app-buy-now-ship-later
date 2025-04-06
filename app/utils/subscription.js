
import { json } from "@remix-run/node";

import prisma from "../db.server";

// const CREATE_SUBSCRIPTION = gql`
//   mutation CreateSubscription(
//     $planName: String!
//     $returnUrl: URL!
//     $terms: String!
//     $cappedAmount: Decimal!
//     $price: Decimal!
//   ) {
//     appSubscriptionCreate(
//       name: $planName
//       returnUrl: $returnUrl
//       lineItems: [
//         {
//           plan: {
//             appUsagePricingDetails: {
//               terms: $terms
//               cappedAmount: { amount: $cappedAmount, currencyCode: USD }
//             }
//           }
//         }
//         {
//           plan: {
//             appRecurringPricingDetails: {
//               price: { amount: $price, currencyCode: USD }
//             }
//           }
//         }
//       ]
//     ) {
//       userErrors {
//         field
//         message
//       }
//       confirmationUrl
//     }
//   }
// `;

export const subscription = async () => {
  const session = await prisma.session.findFirst();

  const { shop, limitOfOrders, accessToken } = session;
  const plan = await prisma.plan.findFirst({
    where: { userId: session?.id },
  });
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
  console.log(plan, "plan");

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

  else {
    cappedAmount = numericRealPrice;
    terms = description;
  }
  try {
    const query = `

 mutation AppSubscriptionCreate {
  appSubscriptionCreate(
    name: "${name} Plan",
    returnUrl: "https://${shop}/admin/apps/buy-now-ship-late/app",
    lineItems: [
      {
        plan: {
          appRecurringPricingDetails: {
            price: { amount: ${numericRealPrice}, currencyCode: USD },
            interval: EVERY_30_DAYS
          }
        }
      },
      {
        plan: {
          appUsagePricingDetails: {
            cappedAmount: { amount: ${cappedAmount}, currencyCode: USD },
          }
        }
      }
    ]
  ) {
    confirmationUrl
    appSubscription {
      id
    }
    userErrors {
      field
      message
    }
  }
}
`;
    const Subscription = await fetch(
      `https://${shop}/admin/api/2024-10/graphql.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Access-Token": accessToken,
        },
        body: JSON.stringify({ query: query }),
      },
    );
    const subscriptionData = await Subscription?.json();

    const responseData = subscriptionData?.data?.appSubscriptionCreate;

    if (responseData?.confirmationUrl) {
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

