import { redirect } from "@remix-run/react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server.js";

export const action = async ({ request }) => {
  try {
    const { topic, session, admin, payload, shop } =
      await authenticate.webhook(request);
    if (!admin || topic !== "ORDERS_CREATE") {
      return new Response("Unauthorized or invalid webhook topic", {
        status: 401,
      });

    }

    const { accessToken, } = session;
    console.log("i am calling");

    const orderID = payload?.admin_graphql_api_id;
    const orderNote = payload;
    const shippingType = payload?.shipping_lines[0]?.code;
    const productId = payload?.line_items[0]?.product_id;
    var orderStatuss = orderNote?.line_items[0]?.properties[0]?.name;
    const customerId = payload?.customer?.admin_graphql_api_id;
    const onlyCustomerId = payload?.customer?.id;
    const customerEmail = payload?.customer?.email;
    console.log(customerId, "customerId");
    console.log(customerEmail, "customerEmail")
    const sessionData = await prisma.session.findFirst({
      where: { shop },

    });
    const tagNeedTobeAdded = sessionData.orderStatus.trim()

    if (!sessionData) {
      throw new Error(`No session found for shop: ${shop}`);
    }

    const { methodName, orderStatus } = sessionData;
    console.log(orderStatuss, "orderStatuss");
    console.log(sessionData.orderStatus, "sessionData.orderStatus")
    const OrderTage = sessionData?.orderStatus
    if (orderStatuss !== undefined) {
      async function addTagsToOrders(customerIds, tags) {
        let hasNextPage = true;
        let after = null;
        let allMatchingOrders = [];

        while (hasNextPage) {
          const ordersResponse = await admin.graphql(
            `#graphql
            query GetOrders($first: Int!, $after: String) {
            orders(first: $first, after: $after, ) {
                edges {
                  cursor
                  node {
                    id
                    name
                    tags
                    customer {
                      id
                    }
                  }
                }
                pageInfo {
                  hasNextPage
                  endCursor
                }
              }
            }`,
            {
              variables: {
                first: 50,
                after: after,
              },
            }
          );

          const ORderWithTage = await ordersResponse.json();

          const ordersData = ORderWithTage?.data?.orders;

          const orderss = ordersData?.edges || [];


          const filterCustomer = orderss.filter(
            (order) => order?.node?.customer?.id === customerId
          );
          const orderStatusName = sessionData.orderStatus.trim().toLowerCase()
          // 👇 Step 2: Filter by tag
          const findOrderWithTag = filterCustomer.filter((cust) => {
            const tags = (cust?.node?.tags || []).map((tag) => tag.trim().toLowerCase());
            return tags.includes(orderStatusName);
          });


          allMatchingOrders.push(...findOrderWithTag);

          // 👇 Step 4: Handle pagination
          hasNextPage = ordersData.pageInfo.hasNextPage;
          after = ordersData.pageInfo.endCursor;
        }


        console.log(allMatchingOrders, "allMatchingOrders");









        // const ordersQuery = `
        //   query {
        //     orders(first: 250, query: "customer_id:${customerIds} AND tag:${sessionData?.orderStatus} " ) {
        //       edges {
        //         node {
        //           id
        //           name
        //         }
        //       }
        //     }
        //   }
        // `;

        // const ordersResponse = await fetch(
        //   `https://${shop}/admin/api/2024-10/graphql.json`,
        //   {
        //     method: "POST",
        //     headers: {
        //       "Content-Type": "application/json",
        //       "X-Shopify-Access-Token": accessToken,
        //     },
        //     body: JSON.stringify({ query: ordersQuery }),
        //   },
        // );

        // if (!ordersResponse.ok)
        //   throw new Error(
        //     `Failed to fetch orders: ${ordersResponse.statusText}`,
        //   );


        const allORders = allMatchingOrders || [];
        const addTagsMutation = `
          mutation AddTagsToOrder($id: ID!, $tags: [String!]!) { tagsAdd(id: $id, tags: $tags) { node { id } userErrors { message } } }
          `;
        const removeTagsMutation = `
          mutation RemoveTagsFromOrder($id: ID!, $tags: [String!]!) {
            tagsRemove(id: $id, tags: $tags) {
              node {
                id
              }
              userErrors {
                message
              }
            }
          }
        `;
        for (const order of allORders) {
          const orderId = order?.node?.id;

          const addResponse = await fetch(
            `https://${shop}/admin/api/2024-10/graphql.json`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": accessToken,
              },
              body: JSON.stringify({
                query: addTagsMutation,
                variables: { id: orderId, tags },
              }),
            },
          );

          const addJsonResponse = await addResponse.json();

          const removeResponse = await fetch(
            `https://${shop}/admin/api/2024-10/graphql.json`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": accessToken,
              },
              body: JSON.stringify({
                query: removeTagsMutation,
                variables: { id: orderId, tags: [sessionData.orderStatus] },
              }),
            },
          );

          const removeJsonResponse = await removeResponse.json();
          // console.log(JSON.stringify(removeJsonResponse, null, 2), "remove response");

          if (removeJsonResponse.errors)
            throw new Error(removeJsonResponse.errors);
        }

      }

      await addTagsToOrders(customerId, ["Dispatched"]);

      const gid = `gid://shopify/Product/${productId}`;
      const mutation = `
        mutation DeleteProduct($id: ID!) {
          productDelete(input: { id: $id }) {
            deletedProductId
            userErrors {
              field
              message
            }
          }
        }
      `;
      const variables = { id: gid };
      try {
        const response = await fetch(
          `https://${shop}/admin/api/2024-10/graphql.json`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-Shopify-Access-Token": accessToken,
            },
            body: JSON.stringify({ query: mutation, variables }),
          },
        );

        const data = await response.json();
        var DeleteProduct = data?.data?.productDelete;
      } catch (err) {
        console.log(err, "error");
      }

      orderStatuss = null;
    } else {
      if (!orderID) {
        return new Response("Invalid order payload", { status: 400 });
      }
      await prisma.session.update({
        where: { shop: shop },
        data: {
          limitOfOrders: sessionData?.limitOfOrders + 1
        }
      })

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
                    title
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
        { variables: { id: orderID } },
      );

      const data = await response.json();
      const deliveryMethod =
        data?.data?.order?.shippingLines?.edges[0]?.node?.originalPriceSet
          ?.presentmentMoney?.amount || "";
      const customer = data?.data?.order?.customer;


      // getting shoopName
      // const SHopName = await admin.graphquery { orders(first: 250, query: \"customer_id:${customerId} AND tag:\\"Shipping Pending\\"\") { edges { node { id name } } } }ql(
      //   `#graphql
      //   query GetShopName {
      //     shop {
      //       name
      //     }
      //   }`
      // );

      // const Shop = await SHopName.json();
      // const shopName = Shop?.data?.shop?.name;

      console.log(shippingType, methodName);
      console.log("Custom shipping method used", shippingType === methodName);

      if (shippingType === methodName) {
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
          { variables: { id: orderID, tags: [tagNeedTobeAdded] } },
        );
        const tagData = await tagResponse.json();
      }

      let hasNextPage = true;
      let after = null;
      let allMatchingOrders = [];

      while (hasNextPage) {
        const res = await admin.graphql(
          `#graphql
          query GetOrders($first: Int!, $after: String) {
          orders(first: $first, after: $after, ) {
              edges {
                cursor
                node {
                  id
                  name
                  tags
                  customer {
                    id
                  }
                }
              }
              pageInfo {
                hasNextPage
                endCursor
              }
            }
          }`,
          {
            variables: {
              first: 50,
              after: after,
            },
          }
        );

        const ORderWithTage = await res.json();

        const ordersData = ORderWithTage?.data?.orders;

        const orderss = ordersData?.edges || [];
        const orderStatusName = sessionData.orderStatus.trim().toLowerCase();

        const filterCustomer = orderss.filter(
          (order) => order?.node?.customer?.id === customerId
        );
        // console.log(JSON.stringify(filterCustomer, null, 2), "filterCustomer");
        console.log(orderStatusName, "orderStatusName");

        // 👇 Step 2: Filter by tag
        const findOrderWithTag = filterCustomer.filter((cust) => {
          const tags = (cust?.node?.tags || []).map(tag => tag.trim().toLowerCase());
          console.log(tags[0] === orderStatusName, tags[0]);


          return tags.includes(orderStatusName);
        });
        console.log(findOrderWithTag, "findOrderWithTag");


        allMatchingOrders.push(...findOrderWithTag);

        // 👇 Step 4: Handle pagination
        hasNextPage = ordersData.pageInfo.hasNextPage;
        after = ordersData.pageInfo.endCursor;
      }


      const orderLength = allMatchingOrders.length


      // console.log(JSON.stringify(allMatchingOrders, null, 2));

      console.log(shippingType === methodName);

      console.log(orderLength, "orderlength");
      console.log(orderStatuss, "orderStatuss")

      if (shippingType === methodName) {

        const shopEmailQuery = `
        query GetShopEmail {
          shop {
            email
          }
        }
      `;
        try {
          const shopEMail = await fetch(
            `https://${shop}/admin/api/2024-10/graphql.json`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "X-Shopify-Access-Token": accessToken,
              },
              body: JSON.stringify({ query: shopEmailQuery }),
            },
          );
          const data = await shopEMail.json();
          var emails = data?.data?.shop?.email;
          console.log(emails, "emails");

        } catch (err) {
          console.log(err, "err");
        }

        // const api = await fetch(
        //   `${process.env.SHOPIFY_APP_URL}/api/shipNow/${onlyCustomerId}/${shop}`,
        //   {
        //     method: "GET",
        //     headers: {
        //       "Content-Type": "application/json",
        //     },
        //   },
        // );
        // const data = await api.json();
        // var url = await data?.redirectTo;
        // console.log(await data?.redirectTo, "redirectURL");

        const url = `${process.env.SHOPIFY_APP_URL}/api/shipNow/${onlyCustomerId}/${shop}`;
        console.log(url, "url");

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
                from: emails,
                subject: "Welcome to Our Store",
                customMessage: `<!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Pending Shipping Orders</title>
          <style>
            body {
              font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
              background-color: #f9f9f9;
              margin: 0;
              padding: 0;
              color: #333;
            }
            .container {
              max-width: 600px;
              margin: 40px auto;
              background: #ffffff;
              padding: 30px;
              border-radius: 10px;
              box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
              text-align: center;
            }
            h2 {
              color: #222;
              font-size: 24px;
              margin-bottom: 20px;
            }
            p {
              font-size: 16px;
              color: #555;
              line-height: 1.6;
            }
            .btn {
              display: inline-block;
              padding: 14px 28px;
              font-size: 16px;
              color: #fff;
              background-color: #0077cc;
              text-decoration: none;
              border-radius: 5px;
              margin-top: 20px;
              transition: background-color 0.3s ease, transform 0.3s ease;
              box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            }
            .btn:hover {
              background-color: #005fa3;
              transform: translateY(-2px);
            }
            .footer {
              margin-top: 30px;
              font-size: 14px;
              color: #888;
            }
          </style>
        </head>
        <body>

        <div class="container">
          <h2>Shipping Orders Pending</h2>
          <p> You have <strong>${orderLength}</strong> Pending Confirmation.</p>

          <a href="${url}"  style="display: inline-block; padding: 14px 28px; font-size: 16px; color: #fff; background-color: #007bff; text-decoration: none; border-radius: 8px; font-weight: bold; box-shadow: 0 4px 6px rgba(0,0,0,0.1); transition: background-color 0.3s ease;">SHIP PENDING ORDERS NOW </a>

          <p class="footer">If you need assistance, please reach out to our support team at <a href="mailto:${emails}">${emails}</a>. Or want see the orders go with this link  <a href="${shop}/pages/customer-orders"> ${shop}/pages/customer-orders </a>  </p>
        </div>

        </body>
        </html>

      `,
              },
            },
          },
        );
        console.log(Initemail.data)
        if (Initemail.data && Initemail.data.customerSendAccountInviteEmail) {
          const { userErrors } =
            Initemail.data.customerSendAccountInviteEmail;
          console.log(userErrors, "userErrors");

          if (userErrors && userErrors.length > 0) {
            console.error("User Errors:", userErrors);
          } else {
            console.log("Mutation executed successfully");
          }
        } else {
          const JSONs = await Initemail.json();
          console.log(JSON.stringify(JSONs.data, null, 2), "json Data");

        }

      }
    }

    return new Response("Webhook processed successfully", { status: 200 });
  } catch (error) {
    console.log(`Error processing webhook: ${error.message}`);

    return new Response("Internal Server Error", { status: 500 });
  }
};
