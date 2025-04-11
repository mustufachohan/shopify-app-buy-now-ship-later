import prisma from "../db.server";
import { authenticate } from "../shopify.server";
export const loader = async ({ request, params }) => {
  const { customerId, shop } = params;
  console.log(customerId, "customer id");

  try {
    if (!customerId || !shop) {
      return new Response(
        JSON.stringify({
          error: "Missing required parameters: customerId or shop",
        }),
        {
          status: 400,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    const session = await prisma.session.findFirst({ where: { shop } });

    if (!session || !session.accessToken) {
      return new Response(
        JSON.stringify({ error: "Session not found for shop: " + shop }),
        {
          status: 403,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        },
      );
    }

    const { accessToken, orderStatus } = session;
    console.log(session.orderStatus.trim().toLowerCase(), "session.orderStatus.trim().toLowerCase()");

    const Dispatched = 'Dispatched';

    let hasNextPage = true;
    let endCursor = null;
    let arrayForStore = [];

    while (hasNextPage) {
      const query = `
        query GetOrders($first: Int!, $after: String) {
          orders(first: $first, after: $after, query: "customer_id:${customerId}" ) {
            pageInfo {
              hasNextPage
              endCursor
            }
            edges {
              node {
                id
                name
                createdAt
                lineItems(first: 10) {
                  edges {
                    node {
                      name
                      product {
                        id
                      }
                    }
                  }
                }
                totalShippingPriceSet {
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
                totalPriceSet {
                  shopMoney {
                    amount
                    currencyCode
                  }
                }
                tags
              }
            }
          }
        }
      `;

      const variables = {
        first: 250,
        after: endCursor,
      };

      const response = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify({ query, variables }),
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const json = await response.json();
      const ordersData = json.data.orders;

      // Push current batch of orders to data array
      arrayForStore.push(...ordersData.edges);

      // Update pagination flags
      hasNextPage = ordersData.pageInfo.hasNextPage;
      endCursor = ordersData.pageInfo.endCursor;
    }

;


    const orderStatusName = session.orderStatus.trim().toLowerCase()
    // 👇 Step 2: Filter by tag
    const data = arrayForStore.filter((cust) => {
      const tags = (cust?.node?.tags || []).map((tag) => tag.trim().toLowerCase());
      console.log(tags, "tags");
      tags
      return tags.includes("dispatched") || tags.includes(orderStatusName.trim().toLowerCase())
    });
    console.log(JSON.stringify(data.splice(1, 4), null, 2), "filterORderWithTag");
    
    return new Response(JSON.stringify({ data }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      },
    });
  } catch (err) {
    console.error("Error fetching orders:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }

};
