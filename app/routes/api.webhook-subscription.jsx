// // app/routes/api.webhook-subscription.jsx

// import { json } from "@remix-run/node";
// import { authenticate } from "../shopify.server";// Assuming you have an authenticate function

// export async function action({ request }) {
//   // Authenticate the admin user (using your own authentication method)
//   const { admin } = await authenticate.admin(request);

//   // Define the GraphQL query for creating the webhook subscription
//   const response = await admin.graphql(
//     `#graphql
//     mutation webhookSubscriptionCreate($topic: WebhookSubscriptionTopic!, $webhookSubscription: WebhookSubscriptionInput!) {
//       webhookSubscriptionCreate(topic: $topic, webhookSubscription: $webhookSubscription) {
//         webhookSubscription {
//           id
//           topic
//           filter
//           format
//           endpoint {
//             __typename
//             ... on WebhookHttpEndpoint {
//               callbackUrl
//             }
//           }
//         }
//         userErrors {
//           field
//           message
//         }
//       }
//     }`,
//     {
//       variables: {
//         topic: "ORDERS_CREATE",  // Webhook topic for order creation
//         webhookSubscription: {
//           callbackUrl: "https://gardening-ski-vocal-montana.trycloudflare.com/api/webhook/order-create", // Shopify should call this endpoint
//           format: "JSON",  // Data format
//           filter: ""  // Optional filter condition
//         }
//       }
//     }
//   );

//   const data = await response.json();

//   console.log("Web hook create",data);

//   // Check for errors and return appropriate response
//   if (data.errors) {
//     return json({ error: data.errors }, { status: 400 });
//   }

//   return json({ data: data.data }, { status: 200 });
// }
