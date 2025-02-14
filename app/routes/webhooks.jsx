import { authenticate } from "../shopify.server";
import fs from "fs";
import path from "path";

export const action = async ({ request }) => {

  try {
    const { topic, session, admin, payload } = await authenticate.webhook(request);
    if (!admin || topic !== "ORDERS_CREATE") {
      return new Response("Unauthorized or invalid webhook topic", { status: 401 });
    }
 const orderID = payload?.admin_graphql_api_id;

const customerId  = payload?.customer?.admin_graphql_api_id
const customerEmail  = payload?.customer?.email
console.log(customerId,"customer ID" , "Customer Email",customerEmail);

    if (!orderID) {

      return new Response("Invalid order payload", { status: 400 });
    }

    const response = await admin.graphql(
      `#graphql
      query getOrder($id: ID!) {
        order(id: $id) {
          id
          displayFulfillmentStatus
          name
          customer {
            id
            displayName
            email
            validEmailAddress
          }
          shippingLines(first: 10) {
            edges {
              node {
                originalPriceSet {
                  presentmentMoney {
                    amount
                  }
                }
              }
            }
          }
        }
      }`,
      { variables: { id: orderID } }
    );

        const data = await response.json();
        console.log(data , "data");

        const deliveryMethod = data.data.order.shippingLines.edges[0].node.originalPriceSet.presentmentMoney?.amount || "";
       const customer  =  data?.data?.order?.customer


console.log(customer?.id , "customer");



        if (deliveryMethod === "0.0") {
          const tagResponse = await admin.graphql(
            `#graphql
            mutation AddOrderTag($id: ID!, $tags: [String!]!) {
              tagsAdd(id: $id, tags: $tags) {
                node {
                  id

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
          console.log(`Order ${orderID} tag update response: ${JSON.stringify(tagData?.data)}`);
        }

        const Initemail = await admin.graphql(
          `#graphql
          mutation CustomerSendAccountInviteEmail($customerId: ID!) {
      customerSendAccountInviteEmail(customerId: $customerId)  {
              customer {
                id
              }
              userErrors {
                field
                message
              }
            }
          }`,
          {
            variables: {
              customerId: customerId,

            }
          }
        );

        if (Initemail.data && Initemail.data.customerSendAccountInviteEmail) {
          const { userErrors } = Initemail.data.customerSendAccountInviteEmail;
          if (userErrors && userErrors.length > 0) {
            console.error("User Errors:", userErrors);
          } else {
            console.log("Mutation executed successfully");
          }
        } else {
          const JSON = await Initemail.json()
          console.error( JSON.data,"JSON Data" );

        }

    return new Response("Webhook processed successfully", { status: 200 });
  } catch (error) {
  console.log(`Error processing webhook: ${error.message}`);


    return new Response("Internal Server Error", { status: 500 });
  }
};
