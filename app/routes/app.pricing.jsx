import { json, Navigate, redirect, useFetcher, useLoaderData, useSearchParams } from "@remix-run/react";
import { useEffect, useState } from "react";
import { Page, Card, Button, Layout, BlockStack, Text, Link, Navigation, Badge } from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";




export async function loader({ request }) {
  const { session, } = await authenticate.admin(request)
  const existingPlan = await prisma.plan.findFirst({
    where: { userId: session?.id },
  });
  const shop = session.shop
  const accessToken = session.accessToken
  const activePlan = await prisma.plan.findFirst({
    where: { userId: session.id }
  })
  
  // const plans = [
  //   {
  //     id: "starter",
  //     name: "Starter",
  //     price: "$12/mo",
  //     FullName: "Starter Plan",
  //     limit: "100",
  //     realPrice: "12",
  //     description: "100 Free Orders Per Month",
  //     extraFee: "$0.08 per extra order",
  //     extraCharge: "0.08",
  //   },
  //   {
  //     id: "growth",
  //     name: "Growth",
  //     price: "$39/mo",
  //     FullName: "Growth Plan",
  //     limit: "500",
  //     realPrice: "39",
  //     description: "500 Free Orders Per Month",
  //     extraFee: "$0.07 per extra order",
  //     extraCharge: "0.07",
  //   },
  //   {
  //     id: "hustler",
  //     name: "Hustler",
  //     price: "$69/mo",
  //     FullName: "Hustler Plan",
  //     limit: "1,000",
  //     realPrice: "69",
  //     description: "1,000 Free Orders Per Month",
  //     extraFee: "$0.06 per extra order",
  //     extraCharge: "0.06",
  //   },
  //   {
  //     id: "enterprise",
  //     name: "Enterprise",
  //     price: "$99/mo",
  //     FullName: "Enterprise Plan",
  //     limit: "Unlimited Orders",
  //     realPrice: "99",
  //     description: "Unlimited Orders",
  //     extraFee: "No extra fee",
  //     extraCharge: "0",
  //   },
  // ];

  // try {
  //   // Step 1: Get current app installation ID
  //   const getCurrentApp = `
  //     query {
  //       currentAppInstallation {
  //         id
  //       }
  //     }`;


  //   const subscriptionRes = await fetch(
  //     `https://${shop}/admin/api/2024-10/graphql.json`,
  //     {
  //       method: "POST",
  //       headers: {
  //         "Content-Type": "application/json",
  //         "X-Shopify-Access-Token": accessToken,
  //       },
  //       body: JSON.stringify({ query: getCurrentApp }),
  //     }
  //   );

  //   const subscriptionData = await subscriptionRes.json();
  //   const installAppId = subscriptionData?.data?.currentAppInstallation?.id;

  //   if (!installAppId) {
  //     console.error("Subscription Error:", subscriptionData?.errors);
  //     return json(
  //       {
  //         error: "Subscription installAppId not found.",
  //         details: subscriptionData?.errors,

  //       },
  //       { status: 400 }
  //     );
  //   }

  //   // Step 2: Get active subscription plan
  //   const getActiveSubscription = `
  //     query {
  //       appInstallation(id: "${installAppId}") {
  //         activeSubscriptions {
  //           id
  //           name
  //           status
  //           createdAt
  //           currentPeriodEnd
  //           lineItems {
  //             id
  //             plan {
  //               pricingDetails {
  //                 ...on AppRecurringPricing {
  //                   interval
  //                   price {
  //                     amount
  //                     currencyCode
  //                   }
  //                 }
  //                 ...on AppUsagePricing {
  //                   terms
  //                   cappedAmount {
  //                     amount
  //                     currencyCode
  //                   }
  //                   balanceUsed {
  //                     amount
  //                     currencyCode
  //                   }
  //                 }
  //               }
  //             }
  //           }
  //         }
  //       }
  //     }`;

  //   const usageRes = await fetch(
  //     `https://${shop}/admin/api/2024-10/graphql.json`,
  //     {
  //       method: "POST",
  //       headers: {
  //         "Content-Type": "application/json",
  //         "X-Shopify-Access-Token": accessToken,
  //       },
  //       body: JSON.stringify({ query: getActiveSubscription }),
  //     }
  //   );

  //   const data = await usageRes.json();
  //   const planName =
  //     data?.data?.appInstallation?.activeSubscriptions?.[0]?.name;

  //   if (!planName) {
  //     return json(
  //       {
  //         error: "No active subscription found.",
  //       },
  //       { status: 404 }
  //     );
  //   }

  //   const activePlan = plans.find((plan) => plan.FullName === planName);


  //   if (!activePlan) {
  //     return json(
  //       {
  //         error: `Active plan "${planName}" not found in local plans.`,

  //         activePlan,
  //       },
  //       { status: 404 }
  //     );
  //   }


  // } catch (error) {
  //   console.error("GraphQL error:", error);
  //   return json({ error: error.message,  }, { status: 500 });
  // }
  return json({activePlan})
}
export async function action({ request }) {
  const { session, admin } = await authenticate.admin(request)
  const formData = await request.formData();
  const plan = JSON.parse(formData.get("plan"))
  const { price, realPrice, } = plan
  const name = plan?.name
  const { shop } = session
  console.log(realPrice, "real Price");




  const Subscription = await admin.graphql(`
mutation AppSubscriptionCreate {
  appSubscriptionCreate(
    name: "${name} Plan",
    test: true
    returnUrl: "https://${shop}/admin/apps/buy-now-ship-later/app",
    lineItems: [
      {
        plan: {
          appRecurringPricingDetails: {
            price: { amount: ${realPrice}, currencyCode: USD },
            interval: EVERY_30_DAYS
          }
        }
      },
      {
        plan: {
          appUsagePricingDetails: {
            cappedAmount: { amount: 99, currencyCode: USD },
            terms: "Up to $99 in usage charges"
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

`);

  const subscriptionData = await Subscription?.json();

  const responseData = subscriptionData?.data?.appSubscriptionCreate;


  if (responseData?.confirmationUrl) {
    return json(
      {
        confirmationUrl: responseData.confirmationUrl
      }
    );
  } else {
    console.error("Subscription Error:", responseData?.userErrors);

    return new Response(
      JSON.stringify({
        error: "Subscription creation failed.",
        details: responseData?.userErrors || "Unknown error occurred."
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }


}

export default function PricingTable() {
  const fetcher = useFetcher();
  const [url, setURL] = useState();
  const [searchParams] = useSearchParams();
  const [activePlanId, setActivePlanId] = useState(null);
  const { activePlan } = useLoaderData()
  console.log(activePlan, "activePlan");

  const plans = [
    {
      id: "starter",
      name: "Starter",
      price: "$12/mo",
      limit: "100",
      realPrice: "12",
      description: "100 Free Orders Per Month",
      extraFee: "$0.08 per extra order",
      extraCharge: "0.08",
    },
    {
      id: "growth",
      name: "Growth",
      price: "$39/mo",
      limit: "500",
      realPrice: "39",
      description: "500 Free Orders Per Month",
      extraFee: "$0.07 per extra order",
      extraCharge: "0.07",
    },
    {
      id: "hustler",
      name: "Hustler",
      limit: "1,000",
      price: "$69/mo",
      realPrice: "69",
      description: "1,000 Free Orders Per Month",
      extraFee: "$0.06 per extra order",
      extraCharge: "0.06"
    },
    {
      id: "enterprise",
      name: "Enterprise",
      limit: "Unlimited Orders",
      price: "$99/mo",
      realPrice: "99",
      description: "Unlimited Orders",
      extraFee: "No extra fee",
      extraCharge: "0"
    },
  ];

  const handleSubscribe = (planId) => {
    setActivePlanId(planId);

    const formData = new FormData();
    const plan = plans.find((plnn) => plnn.id === planId);
    formData.append("plan", JSON.stringify(plan));

    fetcher.submit(formData, {
      method: "POST",
      encType: "application/x-www-form-urlencoded",
    });
  };

  useEffect(() => {
    if (fetcher?.data?.confirmationUrl) {
      setURL(fetcher?.data.confirmationUrl);
      window.open(fetcher.data.confirmationUrl, "_blank");
      setActivePlanId(null); // reset loading state
    }
  }, [fetcher?.data]);
  console.log(activePlan, 'active');

  return (
    <Page title="Choose Your Plan" subtitle="Select the plan that best fits your needs">
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(350px, 3fr))",
        gap: "20px",
        padding: "20px",
      }}
    >
      {plans.map((plan) => (
        <div key={plan.id}>
          <Card>
            <div
              style={{
                padding: "20px",
                textAlign: "center",
                borderBottom: "1px solid #dfe3e8",
              }}
            >
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "8px" }}>
                <Text variant="headingLg" as="h2">
                  {plan.name}
                </Text>
                {plan.name === activePlan.name && <Badge  tone="success">Active</Badge>}
              </div>
  
              <div style={{ margin: "16px 0" }}>
                <Text variant="heading2xl" as="p" fontWeight="bold">
                  {plan.price}
                </Text>
              </div>
            </div>
  
            <div style={{ padding: "20px" }}>
              <BlockStack gap="4">
                <div style={{ minHeight: "100px" }}>
                  <Text as="p" color="subdued">
                    {plan.description}
                  </Text>
  
                  <ul
                    style={{
                      listStyle: "none",
                      padding: "16px 0",
                      margin: 0,
                      width: "100%",
                    }}
                  >
                    <li style={{ padding: "8px 0" }}>
                      <Text as="span"> {plan.extraFee} Fee</Text>
                    </li>
                    <li style={{ padding: "8px 0" }}>
                      <Text as="span">✓ Analytics Dashboard</Text>
                    </li>
                    <li style={{ padding: "8px 0" }}>
                      <Text as="span">✓ Automated Shipping</Text>
                    </li>
                  </ul>
                </div>
  
                <Button
                  primary
                  fullWidth
                  variant="primary"
                  disabled={plan.name === activePlan.name}
                  onClick={() => handleSubscribe(plan.id)}
                  loading={
                    activePlanId === plan.id &&
                    (fetcher.state === "loading" || fetcher.state === "submitting")
                  }
                >
                  {plan.name === activePlan.name ? "Active Plan" : "Subscribe Now"}
                </Button>
              </BlockStack>
            </div>
          </Card>
        </div>
      ))}
    </div>
  </Page>
  );
}
