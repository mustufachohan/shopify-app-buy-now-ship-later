import { authenticate } from "../shopify.server";
import fs from "fs";
import path from "path";

const logToFile = (message) => {
  const logFilePath = path.resolve("./app/routes/logs/webhook.log");
  const logMessage = `${new Date().toISOString()} - ${message}\n`;
  fs.appendFileSync(logFilePath, logMessage, "utf8");
};

export  const action = async ({ request }) => {
  try {
    const { topic, session, admin, payload } = await authenticate.webhook(request);
    if (!admin || topic !== "ORDERS_CREATE") {
      return new Response("Unauthorized or invalid webhook topic", { status: 401 });
    }


    logToFile(`Webhook received: ${topic}, Order ID: ${payload.id}`);
 console.log("this action is working");

    const orderID = payload?.admin_graphql_api_id;
    if (!orderID) {
      logToFile("No order ID found in payload");
      return new Response("Invalid order payload", { status: 400 });
    }

    // Run GraphQL query to get delivery method
    const response = await admin.graphql(
      `#graphql
      query getOrder($id: ID!) {
        order(id: $id) {
          id
          displayFulfillmentStatus
          deliveryMethod
        }
      }`,
      { variables: { id: orderID } }
    );

    const data = await response.json();
    const deliveryMethod = data?.data?.order?.deliveryMethod || "";

    logToFile(`Order ${orderID} delivery method: ${deliveryMethod}`);
    console.log(`Order ${orderID} delivery method: ${deliveryMethod}`)

    // If delivery method is "Buy Now Pay Later", update order tag
    if (deliveryMethod === "Buy Now Pay Later") {
      const tagResponse = await admin.graphql(
        `#
        mutation addOrderTag($id: ID!, $tags: [String!]!) {
          orderTagsAdd(id: $id, tags: $tags) {
            order {
              id
              tags
            }
            userErrors {
              field
              message
            }
          }
        }`,
        { variables: { id: orderID, tags: ["Shipping Pending"] } }
      );

      const tagData = await tagResponse.json();
      logToFile(`Order ${orderID} tag update response: ${JSON.stringify(tagData)}`);
    }

    return new Response("Webhook processed successfully", { status: 200 });
  } catch (error) {
    logToFile(`Error processing webhook: ${error.message}`);
    return new Response("Internal Server Error", { status: 500 });
  }
};
