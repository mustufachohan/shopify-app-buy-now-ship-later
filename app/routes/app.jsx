import { Link, Outlet, useLoaderData, useRouteError } from "@remix-run/react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { NavMenu } from "@shopify/app-bridge-react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import { authenticate } from "../shopify.server";
import { PrismaClient } from "@prisma/client";
import prisma from "../db.server";

export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

export const loader = async ({ request }) => {
  try {
    const { session, admin } = await authenticate.admin(request);
    if (!session) throw new Error("Session not found");

    const { shop } = session;
    const appUrl = process.env.SHOPIFY_APP_URL || "";
    const currentRedirectURL = `${appUrl}/api/shippingProfiles`;

    // Get session data from DB
    const sessionData = await prisma.session.findFirst({ where: { shop } });
    if (!sessionData) throw new Error(`Session data not found for shop: ${shop}`);

    const previousRedirectURL = sessionData.RedirectUrl;
    let serviceID = sessionData.carrierServiceId;

    // Only proceed if redirect URL has changed
    if (previousRedirectURL !== currentRedirectURL) {

      if (!serviceID) {
        const carrierServices = await admin.graphql(`
          query {
            carrierServices(first: 10) {
              edges {
                node {
                  id
                  callbackUrl
                  name
                }
              }
            }
          }
        `);

        const carrierList = carrierServices?.data?.carrierServices?.edges || [];
        const existingService = carrierList.find(srvc => srvc.node.name.includes("Buy now pay later"));

        serviceID = existingService?.node?.id;

        if (serviceID) {
          await admin.graphql(
            `#graphql
            mutation{
              carrierServiceDelete(id:"${serviceID}"){
                deletedId
              }
            }`
          )
        }

        if (!serviceID || previousRedirectURL !== currentRedirectURL) {
          const createCarrierServiceQuery = await admin.graphql(`
            mutation {
              carrierServiceCreate(input: {
                name: "Buy now pay later",
                callbackUrl: "${currentRedirectURL}",
                supportsServiceDiscovery: false,
                active: true
              }) {
                carrierService {
                  id
                }
                userErrors {
                  field
                  message
                }
              }
            }
          `);

          const response = await createCarrierServiceQuery.json()
          console.log({ response });
          const createCarrierService = response?.data?.carrierServiceCreate;
          if (createCarrierService?.userErrors?.length > 0) {
            throw new Error(`Carrier service creation failed: ${JSON.stringify(createCarrierService.userErrors)}`);
          }

          serviceID = createCarrierService?.carrierService?.id;
          if (!serviceID) throw new Error("Failed to retrieve newly created carrier service ID");
        }
      }

      await prisma.session.update({
        where: { id: sessionData.id },
        data: { RedirectUrl: currentRedirectURL, carrierServiceId: serviceID }
      });
    }

    return { apiKey: process.env.SHOPIFY_API_KEY || "" };

  } catch (error) {
    console.error("Loader Error:", error.message);
    return { error: error.message };
  }
};


export default function App() {
  const { apiKey } = useLoaderData();

  return (
    <AppProvider isEmbeddedApp apiKey={apiKey}>
      <NavMenu>
        <Link to="/app" rel="home">
          Home
        </Link>
      </NavMenu>
      <Outlet />
    </AppProvider>
  );
}

// Shopify needs Remix to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers = (headersArgs) => {
  return boundary.headers(headersArgs);
};
