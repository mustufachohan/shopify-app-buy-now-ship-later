import {
  json,
  Link,
  Outlet,
  redirect,
  useLoaderData,
  useRouteError,
} from "@remix-run/react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { NavMenu } from "@shopify/app-bridge-react";
import cron from "node-cron"
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import { authenticate } from "../shopify.server";
import path from "path";
import fs from "fs"
import prisma from "../db.server";

// import prisma from "../db.server.js";
// import { authenticate } from "../shopify.server.js";
import { subscription } from "../utils/subscription";
// import { useEffect } from "react";
export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

// export const loader = async ({ request }) => {
//   const apiKey = process.env.SHOPIFY_API_KEY || "";
// const { session } = await authenticate.admin(request);
// const { shop } = session;
// const sessionData = await prisma.session.findFirst({ where: { shop } });

// const isCongured = Boolean(
//   sessionData.methodName && sessionData.baseShippingCharges,
// );

// if (!isCongured) {
//   return new Response(null, {
//     status: 302,
//     headers: {
//       Location: "/app/settings",
//     },
//   });
// }
// try {
//   // const { session, admin } = await authenticate.admin(request);
//   // if (!session) throw new Error("Session not found");

//   // const { shop } = session;
//   // console.log(shop);

//   // const existingMethodSetup = await prisma?.shippingMethodSetup?.findFirst({
//   //   where: { shop },
//   // });

//   // if (!existingMethodSetup) {
//   //   const queryProfiles = `#graphql
//   //     query GetDeliveryProfiles {
//   //       deliveryProfiles(first: 10) {
//   //         edges {
//   //           node {
//   //             id
//   //             name
//   //             profileLocationGroups {
//   //               locationGroup { id }
//   //               locationGroupZones(first: 10) {
//   //                 edges { node { zone { id name } } }
//   //               }
//   //             }
//   //           }
//   //         }
//   //       }
//   //     }`;

//   //   const profilesResponse = await admin.graphql(queryProfiles);
//   //   const profilesData = (await profilesResponse.json())?.data
//   //     ?.deliveryProfiles?.edges;

//   //   // const updateProfiles = async (profilesToUpdate) => {
//   //   //   const newlyCreatedMethodIds = [];

//   //   //   const updateResults = await Promise.all(
//   //   //     profilesToUpdate?.map(async (profile) => {
//   //   //       const variables = {
//   //   //         id: profile.id,
//   //   //         profile: {
//   //   //           locationGroupsToUpdate: profile?.profileLocationGroups?.map((group) => ({
//   //   //             id: group.locationGroup.id,
//   //   //             zonesToUpdate: (group?.locationGroupZones?.edges || [])?.map((zoneEdge) => ({
//   //   //               id: zoneEdge.node.zone.id,
//   //   //               methodDefinitionsToCreate: [
//   //   //                 {
//   //   //                   name: "Buy Now Pay Later",
//   //   //                   rateDefinition: { price: { amount: 0.0, currencyCode: "USD" } },
//   //   //                 },
//   //   //               ],
//   //   //             })),
//   //   //           })),
//   //   //         },
//   //   //       };

//   //   //       const data = await admin.graphql(
//   //   //         `#graphql
//   //   //         mutation UpdateDeliveryProfile($id: ID!, $profile: DeliveryProfileInput!) {
//   //   //           deliveryProfileUpdate(id: $id, profile: $profile) {
//   //   //             profile {
//   //   //               id
//   //   //               name
//   //   //               profileLocationGroups {
//   //   //                 locationGroupZones(first: 5) {
//   //   //                   edges {
//   //   //                     node {
//   //   //                       zone {
//   //   //                         id
//   //   //                         name
//   //   //                       }
//   //   //                       methodDefinitions(first: 10) {
//   //   //                         edges {
//   //   //                           node {
//   //   //                             id
//   //   //                             name
//   //   //                             rateProvider {
//   //   //                               __typename
//   //   //                               ... on DeliveryRateDefinition {
//   //   //                                 price {
//   //   //                                   amount
//   //   //                                   currencyCode
//   //   //                                 }
//   //   //                               }
//   //   //                             }
//   //   //                           }
//   //   //                         }
//   //   //                       }
//   //   //                     }
//   //   //                   }
//   //   //                 }
//   //   //               }
//   //   //             }
//   //   //             userErrors {
//   //   //               field
//   //   //               message
//   //   //             }
//   //   //           }
//   //   //         }`,
//   //   //         { variables:variables }
//   //   //       );

//   //   //       const response = await data.json();

//   //   //       if (response?.data?.deliveryProfileUpdate?.profile) {
//   //   //         const newMethodIds = response.data.deliveryProfileUpdate.profile.profileLocationGroups
//   //   //           .flatMap(group =>
//   //   //             group.locationGroupZones.edges.flatMap(zone =>
//   //   //               zone.node.methodDefinitions.edges
//   //   //                 .filter(edge => edge.node.name === "Buy Now Pay Later")
//   //   //                 .map(edge => edge.node.id)
//   //   //             )
//   //   //           );

//   //   //         newlyCreatedMethodIds.push(...newMethodIds);
//   //   //       }

//   //   //       return {
//   //   //         success: true,
//   //   //         profile: response.data.deliveryProfileUpdate.profile
//   //   //       };
//   //   //     })
//   //   //   );

//   //   //   if (newlyCreatedMethodIds.length > 0) {
//   //   //     await prisma.shippingMethodSetup.create({
//   //   //       data: {
//   //   //         shop,
//   //   //         methodDefinitionIds: newlyCreatedMethodIds[0],
//   //   //         setupCompleted: true
//   //   //       }
//   //   //     });
//   //   //   }

//   //   //   return updateResults;
//   //   // };

//   //   // const results = await updateProfiles(profilesData?.map((p) => p.node));

//   //   return json({
//   //     apiKey,
//   //     message: "Initial Shipping Method Setup Completed",
//   //     success: true,
//   //   });
//   // }

//   return json({
//     apiKey,
//     message: "Shipping Method Setup Already Exists",
//     success: false,
//   });
// } catch (error) {
//   console.error("Loader error:", error?.message);
//   return json({
//     apiKey,
//     message: "Error in Setup",
//     success: false,
//     error: error.message,
//   });
// }
//   return json({ apiKey });
// };

const lastRunFilePath = path.join(process.cwd(), 'lastRunDate.json');



function getLastRunDate() {
  if (fs.existsSync(lastRunFilePath)) {
    const lastRun = JSON.parse(fs.readFileSync(lastRunFilePath, 'utf8'));
    return new Date(lastRun.date);
  }
  return new Date(0);
}


function saveLastRunDate() {
  const lastRun = { date: new Date().toISOString() };
  fs.writeFileSync(lastRunFilePath, JSON.stringify(lastRun), 'utf8');
}


export const loader = async ({ request }) => {
  const url = new URL(request.url);
  const { redirected } = redirect()
  const { session, admin, } = await authenticate.admin(request);
  const { shop } = session;
  const accessToken = session.accessToken

  const existingPlan = await prisma.plan.findFirst({
    where: { userId: session?.id },
  });
  const plans = [
    {
      id: "starter",
      name: "Starter",
      price: "$12/mo",
      FullName : "Starter Plan",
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
      FullName : "Growth Plan",
      limit: "500",
      realPrice: "39",
      description: "500 Free Orders Per Month",
      extraFee: "$0.07 per extra order",
      extraCharge: "$0.07",

    },
    {
      id: "hustler",
      name: "Hustler",
      limit: "1,000",
      price: "$69/mo",
      FullName : "Hustler Plan",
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
      FullName : "Enterprise Plan",
      description: "Unlimited Orders",
      extraFee: "No extra fee",
      extraCharge: "0"
    },
  ];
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
      const planName = data.data.appInstallation.activeSubscriptions[0]?.name
      console.log(JSON.stringify(data.data.appInstallation.activeSubscriptions, null, 2));
console.log(planName ,  );


      const ActivePlan = plans.filter((plan) => plan.FullName === planName)
      console.log(ActivePlan, "ActivePlan");
    if (existingPlan) {
    await prisma.plan.update({
      where: { id: existingPlan.id },
      data: {
        name: ActivePlan[0].name,
        price: ActivePlan[0].price,
        extraCharge: ActivePlan[0].extraCharge,
        limit: ActivePlan[0].limit,
        realPrice: ActivePlan[0].realPrice,
        description: ActivePlan[0].description,
        extraFee: ActivePlan[0].extraFee,
      },
    });
  } else {
    await prisma.plan.create({
      data: {
        name: ActivePlan[0].name,
        price: ActivePlan[0].price,
        realPrice: ActivePlan[0].realPrice,
        extraCharge: ActivePlan[0].extraCharge,
        limit: ActivePlan[0].limit,
        description: ActivePlan[0].description,
        extraFee: ActivePlan[0].extraFee,
        userId: session.id,
      },
    });
  }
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
  // if (existingPlan) {
  //   await prisma.plan.update({
  //     where: { id: existingPlan.id },
  //     data: {
  //       name: plan.name,
  //       price: plan.price,
  //       extraCharge: plan.extraCharge,
  //       limit: plan.limit,
  //       realPrice: plan.realPrice,
  //       description: plan.description,
  //       extraFee: plan.extraFee,
  //     },
  //   });
  // } else {
  //   await prisma.plan.create({
  //     data: {
  //       name: plan.name,
  //       price: plan.price,
  //       realPrice: plan.realPrice,
  //       extraCharge: plan.extraCharge,
  //       limit: plan.limit,
  //       description: plan.description,
  //       extraFee: plan.extraFee,
  //       userId: session.id,
  //     },
  //   });
  // }






  const lastRunDate = getLastRunDate();
  const plainData = await prisma.plan.findFirst({
    where: { userId: session.id }
  })
  console.log(plainData, "plainData");



  const currentDate = new Date();
  const differenceInDays = (currentDate - lastRunDate) / (1000 * 3600 * 24);

  if (differenceInDays >= 30) {
    try {
      // Call your subscription logic
      const confirmationUrl = await subscription(prisma, shop);
      const url = await confirmationUrl.json();

      console.log('Confirmation URL:', url.confirmationUrl);


      saveLastRunDate();
    } catch (err) {
      console.log("Error in getting confirmation URL:", err);
    }
  }


  cron.schedule('0 0 * * *', async () => {

    const lastRunDate = getLastRunDate();
    const currentDate = new Date();
    const differenceInDays = (currentDate - lastRunDate) / (1000 * 3600 * 24);

    if (differenceInDays >= 30) {
      try {
        const confirmationUrl = await subscription(prisma, shop);
        const url = await confirmationUrl.json();
        console.log('Confirmation URL:', url.confirmationUrl);
        saveLastRunDate();
      } catch (err) {
        console.log("Error in getting confirmation URL:", err);
      }
    }
  });


  return { apiKey: process.env.SHOPIFY_API_KEY };
};

export default function App() {
  const { apiKey, } = useLoaderData();


  return (
    <AppProvider isEmbeddedApp apiKey={apiKey}>
      <NavMenu>
        <Link to="/app" rel="home">Home</Link>
        <Link to="/app/countries">Countries</Link>
        <Link to="/app/pricing">Pricing</Link>
        <Link to="/app/settings">Settings</Link>
      </NavMenu>
      <Outlet />
    </AppProvider>
  );
}

export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
