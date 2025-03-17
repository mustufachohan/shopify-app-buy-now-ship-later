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
import { PrismaClient } from "@prisma/client";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
// import prisma from "../db.server.js";
// import { authenticate } from "../shopify.server.js";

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
  const shop = url.searchParams.get("shop");
  const db = new PrismaClient();

  if (!shop) {
    return redirect("/login");
  }

  const session = await db.session.findUnique({
    where: { shop },
    include: { subscriptions: true },
  });

  if (!session || session.subscriptions.length === 0) {
    return redirect("/pricing");
  }

  return { apiKey: process.env.SHOPIFY_API_KEY };
};

export default function App() {
  const { apiKey, hasSubscription } = useLoaderData();

  // Agar subscription nahi hai toh Pricing Table show karein
  if (!hasSubscription) {
    return <PricingTable />;
  }

  return (
    <AppProvider isEmbeddedApp apiKey={apiKey} i18n={enTranslations}>
      <NavMenu>
        <Link to="/app" rel="home">Home</Link>
        <Link to="/app/countries">Countries</Link>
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
