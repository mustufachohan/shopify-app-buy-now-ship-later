import { redirect } from "@remix-run/node";
import prisma from "../db.server";

export const loader = async ({ request, params }) => {
  const { customerId, shop } = params;
  console.log();

  const session = await prisma.session.findFirst({ where: { shop } });
  const { accessToken } = session;

  const query = `
    query {
      orders(first: 250, query: "customer_id:${customerId} AND tag:\\"Shipping Pending\\"") {
        edges {
          node {
            id
            name
             lineItems(first: 10) {
          edges {
            node {
              id
              title
              quantity
               weight {
                value
                unit
              }
              variant {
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
        body: JSON.stringify({ query }),
      },
    );

    const data = await response.json();
    var orders = data?.data?.orders?.edges?.length;
    console.log(data?.data?.orders?.edges ,"data.data.orders.edges");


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
    var productTage = data?.data?.products?.edges[0]?.node?.id;

    console.log(productTage, "productTage");
  } catch (err) {
    console.log(err, "error");
    console.log(data, "error");
  }
  if (!productTage) {
    const query2 = `
  mutation {
    productCreate(input: {
      title: "Shipping For ${orders} Orders ",
      tags: ["${orders}", "${customerId}"]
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
          price: "19.99"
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
      var id = PRice?.data?.productVariantsBulkCreate?.productVariants[0]?.id;

      console.log(id, "VarientID");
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
      id: id,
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
      console.log(err.data.message, "error");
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
      console.log(err.data.message, "error");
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

      if (id) {
        return new Response(
          JSON.stringify({
            redirectTo: `https://${shop}?variantId=${id.split("/").pop()}&action="buynow"`,
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "Access-Control-Allow-Origin": "*",
            },
          },
        );
      } else {
        return new Response("Did not get the Id");
      }
    } catch (err) {
      console.log(err.data.message, "error");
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
      console.log(err.data.message, "error");
    }

    return new Response(
      JSON.stringify({
        redirectTo: `https://${shop}?variantId=${ProductVarienID.split("/").pop()}&action="buynow"`,
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      },
    );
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

  return new Response(htmlContent, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
    },
  });
};
