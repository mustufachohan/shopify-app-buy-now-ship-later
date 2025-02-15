import { authenticate } from "../shopify.server";

export const action = async ({ request }) => {

  try {
    const { topic, session, admin, payload, shop } = await authenticate.webhook(request);
    if (!admin || topic !== "ORDERS_CREATE") {
      return new Response("Unauthorized or invalid webhook topic", { status: 401 });
    }
    const orderID = payload?.admin_graphql_api_id;

    const customerId = payload?.customer?.admin_graphql_api_id
    const onlyCustomerId = payload?.customer?.id
    const customerEmail = payload?.customer?.email
    console.log(customerId, "customer ID", "Customer Email", customerEmail);
    console.log(payload, "payload data");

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
    console.log(data, "data");

    const deliveryMethod = data.data.order.shippingLines.edges[0].node.originalPriceSet.presentmentMoney?.amount || "";
    const customer = data?.data?.order?.customer



    // getting shoopName
    // const SHopName = await admin.graphql(
    //   `#graphql
    //   query GetShopName {
    //     shop {
    //       name
    //     }
    //   }`
    // );

    // const Shop = await SHopName.json();
    // const shopName = Shop?.data?.shop?.name;




  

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


    const orders = await admin.graphql(
      `#graphql
          query GetOrders {
            orders(first: 250,  query: "customer_id:${onlyCustomerId} tag:\\"Shipping Pending\\"") {
              edges {
                node {
                  id
                  name
                }
              }
            }
          }`,

    );

    const ORderWithTage = await orders?.json();
    const orderLenght = ORderWithTage?.data?.orders?.edges?.length
    console.log(orderLenght, "orderLegth");
    const Initemail = await admin.graphql(
      `#graphql
          mutation CustomerSendAccountInviteEmail($customerId: ID!, $email: EmailInput!) {
            customerSendAccountInviteEmail(customerId: $customerId, email: $email) {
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
          email: {
            to: customerEmail,
            from: "Your Store <developers@qfnetwork.org>",
            subject: "Welcome to Our Store",
            customMessage: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Pending Shipping Orders</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      background-color: #f4f4f4;
      margin: 0;
      padding: 0;
    }
    .container {
      max-width: 600px;
      margin: 20px auto;
      background: #ffffff;
      padding: 20px;
      border-radius: 8px;
      box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.1);
      text-align: center;
    }
    h2 {
      color: #333;
    }
    p {
      font-size: 16px;
      color: #555;
    }
      .im{
      display: none;
      }
   .btn {
  display: inline-block;
  padding: 12px 24px;
  font-size: 16px;
  color: white;
  background-color: #007bff;
  text-decoration: none;
  border-radius: 8px;
  margin-top: 20px;
  font-weight: bold;
  transition: all 0.3s ease-in-out;
  box-shadow: 0px 4px 6px rgba(0, 0, 0, 0.1);
  border: none;
  cursor: pointer;
}

.btn:hover {
  background-color: #0056b3;
  box-shadow: 0px 6px 12px rgba(0, 0, 0, 0.2);
  transform: translateY(-2px);
}

.btn:active {
  background-color: #004494;
  box-shadow: 0px 2px 6px rgba(0, 0, 0, 0.15);
  transform: translateY(0);
}
  tbody{
  display:none;
  }
    .footer {
      margin-top: 20px;
      font-size: 14px;
      color: #888;
    }
  </style>
</head>
<body>

  <div class="">
    <h2>From store,</h2>
    <p>You currently have <strong>${orderLenght}</strong> shipping orders pending.</p>

  <a href="${process.env.SHOPIFY_APP_URL}/api/shipNow/${onlyCustomerId}/${shop}" style="display: inline-block; padding: 12px 24px; font-size: 16px; color: white; background-color: #007bff; text-decoration: none; border-radius: 8px; margin-top: 20px; font-weight: bold; transition: all 0.3s ease-in-out; box-shadow: 0px 4px 6px rgba(0, 0, 0, 0.1); border: none; cursor: pointer;" onmouseover="this.style.backgroundColor='#0056b3'; this.style.boxShadow='0px 6px 12px rgba(0, 0, 0, 0.2)'; this.style.transform='translateY(-2px)';" onmouseout="this.style.backgroundColor='#007bff'; this.style.boxShadow='0px 4px 6px rgba(0, 0, 0, 0.1)'; this.style.transform='translateY(0)';" onclick="this.style.backgroundColor='#004494'; this.style.boxShadow='0px 2px 6px rgba(0, 0, 0, 0.15)'; this.style.transform='translateY(0)';">SHIP NOW</a>


    <p class="footer">If you have any questions, feel free to contact our support team.</p>
  </div>

</body>
</html>
`

          }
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

      console.log(JSON, 'JDON data');

    }

    return new Response("Webhook processed successfully", { status: 200 });
  } catch (error) {
    console.log(`Error processing webhook: ${error.message}`);


    return new Response("Internal Server Error", { status: 500 });
  }
};
