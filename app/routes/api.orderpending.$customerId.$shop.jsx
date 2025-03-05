import prisma from "../db.server";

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

    const { accessToken } = session;

    const query = `
   query GetOrders {
      orders(first: 250, query: "customer_id:${customerId} AND (tag:'Shipping Pending' OR tag:'Dispatched')") {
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

    const response = await fetch(
      `https://${shop}/admin/api/2024-10/graphql.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Access-Token": accessToken,
        },
        body: JSON.stringify({ query }),
      },
    );

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();
    return new Response(JSON.stringify(data), {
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
