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

export const loader = async ({ request }) => {
  const url = new URL(request.url);
  const { session, admin } = await authenticate.admin(request);

  const { shop, } = session


  if (!shop) {
    return redirect("/login");
  }
  const sesssionData = await prisma.plan.findFirst({
    where: { userId: session.id }

  })
  // const session = await db.session.findUnique({
  //   where: { shop },
  //   include: { subscriptions: true },
  // });

  cron.schedule('0 0 * * *', async () => {
    try {
      // Assuming `subscription` is already imported or defined somewhere
      const confirmationUrl = await subscription(prisma, shop);
      const url = await confirmationUrl.json();

      // Log the confirmation URL or perform any further action
      console.log('Confirmation URL:', url.confirmationUrl);

      // Any other logic you want to execute after getting the confirmation URL can go here
    } catch (err) {
      console.log("Error in getting confirmation URL:", err);
    }
  });


  return { apiKey: process.env.SHOPIFY_API_KEY };
};

export default function App() {
  const { apiKey, confirmationUrl } = useLoaderData();

  // Agar subscription nahi hai toh Pricing Table show karein

  // useEffect(() => {
  //   if (confirmationUrl) {

  //     window.open(confirmationUrl, "_blank")
  //   }

  // }, [])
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
