import { json } from "node:stream/consumers";
import prisma from "../db.server.js";

const getShippingFeeByLocation = async ({ accessToken, customerId, shop }) => {
  const customerGID = `gid://shopify/Customer/${customerId}`;
  let countryCode;
  const customerQuery = `
    query{
      customer(id:"${customerGID}"){
        defaultAddress{
          countryCodeV2
        }
      }
    }`;
  const response = await fetch(
    `https://${shop}/admin/api/2024-10/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": accessToken,
      },
      body: JSON.stringify({ query: customerQuery }),
    },
  );

  const data = await response.json();
  countryCode = data?.data?.customer
    ? data?.data?.customer?.defaultAddress
      ? data?.data?.customer?.defaultAddress?.countryCodeV2
      : null
    : null;

  if (!countryCode) {
    const ordersQuery = `query {
      orders(first: 250, query: "customer_id:${Number(customerId)}") {
        edges {
          node {
            name
            id
            shippingAddress{
              countryCodeV2
            }
          }
        }
      }
    }`;

    const response = await fetch(
      `https://${shop}/admin/api/2024-10/graphql.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Access-Token": accessToken,
        },
        body: JSON.stringify({ query: ordersQuery }),
      },
    );

    const orderData = await response.json();
    const orderEdges = orderData?.data?.orders?.edges;
    const lastOrder = orderEdges[orderEdges.length - 1];
    countryCode = lastOrder?.node?.shippingAddress?.countryCodeV2;
  }
  return { countryCode };
};

export const loader = async ({ request, params }) => {
  const { customerId, shop } = params;
  const appUrl = process.env.SHOPIFY_APP_URL;
  let redirectUrl;
  let shippingFee;
  let productTage;
  let variantId;
  const session = await prisma.session.findFirst({ where: { shop } });
  // const conditions = await prisma.condition.findMany({
  //   where: { userId: session.id },
  // });
  // console.log(conditions, "conditions");

  const { accessToken } = session;

  const query = `
              query {
        orders(first: 250, query: "customer_id:${Number(customerId)} AND tag:'Shipping Pending'") {
          edges {
            node {
              name
              id
              lineItems(first: 250) {
                edges {
                  node {
                    name
                    id
                    quantity
                    variant {
                      price
                      id
                      title
                    }
                  }
                }
              }
              subtotalPriceSet{
                presentmentMoney{
                  amount
                }
              }
              shippingLines(first: 250) {
                edges {
                  node {
                    title
                    originalPriceSet {
                      shopMoney {
                        amount
                      }
                    }
                  }
                }
              }
              totalWeight
              currentTotalWeight
            }
          }
        }
      }
      `;

  try {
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

    const data = await response.json();
    var orders = data?.data?.orders?.edges?.length;
    var edges = data?.data?.orders?.edges;

    console.log(
      JSON.stringify(data?.data?.orders?.edges, null, 2),
      "data.data.orders.edges",
    );
    const allLineItems = edges
      .flatMap((order) => order?.node?.lineItems?.edges || [])
      ?.map((item) => item.node);

    const totalWeight = edges.reduce(
      (sum, order) => sum + (parseFloat(order.node?.totalWeight) || 0),
      0,
    );

    const totalPrice = edges.reduce(
      (sum, order) =>
        sum +
        (parseFloat(order.node?.subtotalPriceSet?.presentmentMoney?.amount) ||
          0),
      0,
    );
    const allShippinglines = edges
      ?.flatMap((order) => order?.node?.shippingLines?.edges || [])
      ?.map((item) => item?.node);
    console.log(JSON.stringify(allShippinglines, null, 2));

    const currentTotalWeight = edges.reduce(
      (sum, order) => sum + (parseFloat(order.node?.currentTotalWeight) || 0),
      0,
    );

    const totalQuantity = allLineItems?.reduce(
      (sum, item) => sum + (item?.quantity || 0),
      0,
    );

    // const totalPrice = allLineItems.reduce(
    //   (sum, item) => sum + (parseFloat(item.variant?.price) || 0),
    //   0,
    // );

    const { countryCode } = getShippingFeeByLocation({
      accessToken,
      customerId,
      shop,
    });

    const countryShipping = await prisma.countries.findFirst({
      where: { userId: session.id, code: countryCode },
    });

    const calculateShippingFee = async (
      weight,
      totalPrice,
      quantity,
      ordersCount,
    ) => {
      const baseShippingFee =
        countryShipping.shippingFee || session.baseShippingCharges;
      console.log("totalPrice", totalPrice);
      console.log("weight", weight);
      console.log("quantity", quantity);
      // console.log("ordersCount", ordersCount);

      const conditions = await prisma.condition.findMany({
        where: { userId: session.id },
      });

      console.log({ conditions });

      if (conditions.length) {
        // Sort conditions by priority (ascending)
        const sortedConditions = [...conditions].sort(
          (a, b) => a.priority - b.priority,
        );

        let discountAmount = 0;
        let appliedCondition = null;

        for (const condition of sortedConditions) {
          if (
            condition.type === "totalPrice" &&
            totalPrice >= condition.value
          ) {
            discountAmount = condition.discount;
            appliedCondition = condition;
            break; // Stop after the highest-priority matching condition
          }
          if (condition.type === "weight" && weight >= condition.value) {
            discountAmount = condition.discount;
            appliedCondition = condition;
            break;
          }
          if (condition.type === "quantity" && quantity >= condition.value) {
            discountAmount = condition.discount;
            appliedCondition = condition;
            break;
          }
        }

        console.log("Applied Condition:", appliedCondition);
        console.log("Discount Amount:", discountAmount);

        // Apply discount: Reduce by percentage, but never go negative
        const discountedShippingFee =
          baseShippingFee * (1 - discountAmount / 100);

        // Multiply by number of orders
        const totalShippingFee = Math.max(0, discountedShippingFee);

        return totalShippingFee;
      }

      // No condition met, return base price per order multiplied by orders count
      return baseShippingFee;
    };

    shippingFee = await calculateShippingFee(
      totalWeight,
      totalPrice,
      totalQuantity,
      orders,
    );
    console.log(shippingFee, "shippingFee");
  } catch (err) {
    console.log(err, "error");
  }

  const productByTage = `
        query GetProductsByTag {
        products(first: 10, query: "tag:${orders}") {
        edges {
          node {
            id
            title
            tags
          }
        }
      }
    }
      `;
  try {
    const response = await fetch(
      `https://${shop}/admin/api/2024-10/graphql.json`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Shopify-Access-Token": accessToken,
        },
        body: JSON.stringify({ query: productByTage }),
      },
    );

    const data = await response.json();
    productTage = data?.data?.products?.edges[0]?.node?.id;

    console.log(productTage, "productTage");
  } catch (err) {
    console.log(err, "error");
  }
  if (!productTage) {
    const query2 = `
      mutation {
        productCreate(input: {
          title: "Shipping For ${orders} Orders ",
          tags: ["${orders}", "${customerId}", "temporary_product"]
        }) {
          product {
            id
            title
      }
          userErrors {
            field
            message
          }
        }
      }
      `;
    try {
      const response = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify({ query: query2 }),
        },
      );

      const data = await response.json();
      var productId = data?.data?.productCreate?.product?.id;

      console.log(data?.data, "productCreated");
    } catch (err) {
      console.log(err, "error");
      console.log(data, "errr");
    }
    const addVariantQuery = `
        mutation {
          productVariantsBulkCreate(productId: "${productId}", variants: [
            {
              price: ${Number(shippingFee)}
      optionValues: [
              { name: "Default", optionName: "Title" }
            ]
              }
          ]) {
            productVariants {
              id
              price
            }
            userErrors {
              field
              message
            }
          }
        }
      `;

    try {
      const response = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify({ query: addVariantQuery }),
        },
      );

      const data = await response.json();
      const PRice = data;
      variantId =
        PRice?.data?.productVariantsBulkCreate?.productVariants[0]?.id;

      console.log(variantId, "VarientID");
    } catch (err) {
      console.log(err, "error");
    }

    const getInvenroty = `
        query GetInventoryItemId($id: ID!) {
          productVariant(id: $id) {
            inventoryItem {
              id
            }
          }
        }

        `;
    const variable = {
      id: variantId,
    };
    const payloadMy = {
      query: getInvenroty,
      variables: variable,
    };
    try {
      const response = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify(payloadMy),
        },
      );

      const data = await response.json();
      var inventoryId = data?.data?.productVariant?.inventoryItem?.id;
      console.log(inventoryId, "inventoryItemId");
    } catch (err) {
      console.log(err?.data?.message, "error");
    }
    const getLocations = `
      query GetLocations {
        locations(first: 10) {
          edges {
            node {
              id
              name
            }
          }
        }
      }
      `;
    try {
      const response = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify({ query: getLocations }),
        },
      );

      const data = await response.json();
      var locationID = data?.data?.locations?.edges[1]?.node?.id;
      console.log(locationID, "locationId");
    } catch (err) {
      console.log(err?.data?.message, "error");
    }

    const setInventoryQuantity = `mutation SetInventoryQuantities($input: InventorySetQuantitiesInput!) {
        inventorySetQuantities(input: $input) {
          inventoryAdjustmentGroup {
            createdAt
            reason
            changes {
              name
              delta
            }

          }

          userErrors {
            field
            message
          }

        }
      }`;

    const InventoryVariables = {
      input: {
        ignoreCompareQuantity: true,
        name: "available",
        reason: "restock",
        quantities: [
          {
            inventoryItemId: inventoryId,
            locationId: locationID,
            quantity: 1,
          },
        ],
      },
    };
    try {
      const response = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify({
            query: setInventoryQuantity,
            variables: InventoryVariables,
          }),
        },
      );

      var data = await response.json();

      console.log(data?.data, "inventoryItemAdd");
    } catch (err) {
      console.log(err, "error");
      console.log(data?.data?.userErros);
    }

    const publicationidQuerry = `
        query GetPublications {
          publications(first: 10) {
                edges {
                              node {
      id
                                          name
                                          collections(first: 5) {
                                            edges {
                                              node {
                                                id
                                                title
                                              }
                                            }
                                          }
                                        }
                                      }
                                    }
                                  }
                                `;
    try {
      const response = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify({ query: publicationidQuerry }),
        },
      );

      const data = await response.json();
      var publicationidPOS = data?.data?.publications?.edges[0]?.node?.id;

      var publicationidShop = data?.data?.publications?.edges[1]?.node?.id;
      var publicationidOnlineStore =
        data?.data?.publications?.edges[2]?.node?.id;

      console.log(data?.data?.publications, "publication");
    } catch (err) {
      console.log(err, "error");
    }

    const PublishChannel = `
        mutation PublishProduct($id: ID!, $input: [PublicationInput!]!) {
          publishablePublish(id: $id, input: $input) {
            publishable {
              availablePublicationsCount {
                count
              }
            }
            userErrors {
              field
              message
            }
          }
        }
        `;
    const variables = {
      id: productId,
      input: [
        {
          publicationId: publicationidOnlineStore,
        },
        {
          publicationId: publicationidPOS,
        },
        {
          publicationId: publicationidShop,
        },
      ],
    };
    const payload = {
      query: PublishChannel,
      variables: variables,
    };

    console.log("redirecting");
    console.log(variantId, "Variant Id");
    redirectUrl = `https://${shop}?variantId=${variantId.split("/").pop() || ProductVarienID.split("/").pop()}&action=buynow`;

    try {
      const response = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify(payload),
        },
      );

      const data = await response.json();
      const PRice = data;

      if (variantId) {
        redirectUrl = `https://${shop}?variantId=${ProductVarienID.split("/").pop()}&action=buynow`;
        return new Response(null, {
          status: 302,
          headers: {
            Location: `https://${shop}?variantId=${ProductVarienID.split("/").pop()}&action=buynow`,
          },
        });
      } else {
        return new Response("Did not get the Id");
      }
    } catch (err) {
      console.log(err?.data?.message, "error");
    }
  } else {
    const ProductVarient = `
      query {
        product(id: "${productTage}") {
          id
          title
          description
          variants(first: 10) {
            nodes {
              id
              title
              price
            }
          }
          collections(first: 5) {
            nodes {
              id
              title
            }
          }
        }
      }
    `;
    try {
      const response = await fetch(
        `https://${shop}/admin/api/2024-10/graphql.json`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Shopify-Access-Token": accessToken,
          },
          body: JSON.stringify({ query: ProductVarient }),
        },
      );

      const data = await response.json();
      var ProductVarienID = data?.data?.product.variants.nodes[0]?.id;
    } catch (err) {
      console.log(err?.data?.message, "error");
    }

    redirectUrl = `https://${shop}?variantId=${ProductVarienID.split("/").pop()}&action=buynow`;

    console.log(redirectUrl);

    return new Response(null, {
      status: 302,
      headers: {
        Location: `https://${shop}?variantId=${ProductVarienID.split("/").pop()}&action=buynow`,
      },
    });
  }

  const htmlContent = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Please Wait...</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    background-color: #f4f4f4;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    height: 100vh;
                    margin: 0;
                }
                .container {
                    text-align: center;
                    background: #ffffff;
                    padding: 30px;
                    border-radius: 10px;
                    box-shadow: 0px 4px 10px rgba(0, 0, 0, 0.1);
                }
                h1 {
                    color: #007bff;
                }
                p {
                    font-size: 18px;
                    color: #555;
                }
                .loader {
                    margin-top: 20px;
                    border: 5px solid #f3f3f3;
                    border-top: 5px solid #007bff;
                    border-radius: 50%;
                    width: 50px;
                    height: 50px;
                    animation: spin 1s linear infinite;
                    display: inline-block;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>Please Wait...</h1>
                <p>Your request is being processed.</p>
                <div class="loader"></div>
            </div>
        </body>
        </html>
      `;

  // return new Response(htmlContent, {
  //   status: 200,
  //   headers: {
  //     "Access-Control-Allow-Origin": "*",
  //   },
  // });

  console.log(redirectUrl);

  return new Response(null, {
    status: 302,
    headers: {
      Location: `${appUrl}/api/shipNow/${customerId}/${shop}`,
    },
  });
};
