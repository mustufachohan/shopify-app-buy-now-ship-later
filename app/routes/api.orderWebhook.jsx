// // app/routes/api.orderWebhook.jsx

// import { json } from "@remix-run/node";
// import { authenticate } from "../shopify.server"; // Assuming you have an authenticate utility
// import crypto from "crypto";

// const SHOPIFY_APP_SECRET = "your-shopify-app-secret"; // Replace with your Shopify app secret

// export async function action({ request }) {
//   const hmacHeader = request.headers.get("X-Shopify-Hmac-Sha256");
//   const body = await request.text();

//   // Verify the HMAC signature to ensure the webhook is from Shopify
//   const calculatedHmac = crypto
//     .createHmac("sha256", SHOPIFY_APP_SECRET)
//     .update(body, "utf8")
//     .digest("base64");

//   if (calculatedHmac !== hmacHeader) {
//     return json({ error: "Invalid HMAC signature" }, { status: 400 });
//   }

//   // Parse the raw body of the webhook
//   const webhookData = JSON.parse(body);
//   const orderId = webhookData.id; // Extract the order ID from the payload

//   // Authenticate the admin user (using your own authentication method)
//   const { admin } = await authenticate.admin(request);

//   // Query Shopify's GraphQL API to check the delivery method of the order
//   const response = await admin.graphql(
//     `#graphql
//     query {
//       order(id: "gid://shopify/Order/${orderId}") {
//         id
//         shippingLines {
//           title
//         }
//       }
//     }`,
//   );

//   const data = await response.json();
//   const deliveryMethod = data.data.order.shippingLines?.[0]?.title; // Check if the delivery method is "Buy Now Pay Later"

//   // If delivery method is "Buy Now Pay Later", update order tags with "shipping pending"
//   if (deliveryMethod === "Buy Now Pay Later") {
//     const updateTags = await admin.graphql(
//       `#graphql
//       mutation updateOrderTags($orderId: ID!, $tags: String!) {
//         orderUpdate(id: $orderId, input: { tags: $tags }) {
//           order {
//             id
//             tags
//           }
//           userErrors {
//             field
//             message
//           }
//         }
//       }`,
//       {
//         variables: {
//           orderId: `gid://shopify/Order/${orderId}`,
//           tags: "shipping pending", // Add the "shipping pending" tag to the order
//         },
//       }
//     );

//     const tagResponse = await updateTags.json();

//     console.log("tag order",tagResponse);

//     // Handle any errors from the mutation
//     if (tagResponse.errors || tagResponse.data.orderUpdate.userErrors.length > 0) {
//       return json({ error: tagResponse.errors || tagResponse.data.orderUpdate.userErrors }, { status: 400 });
//     }
//   }

//   // Respond with success if the tag was added successfully
//   return json({ success: true });
// }
