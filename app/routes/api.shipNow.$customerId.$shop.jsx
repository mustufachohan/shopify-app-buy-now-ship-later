import prisma from "../db.server";

export const loader = async ({ request, params }) => {
  const { customerId, shop } = params;


  const session = await prisma.session.findFirst({ where: { shop } });
  const { accessToken } = session;

  console.log(shop, "shop", accessToken, "accessToken");
  console.log(customerId, "customerID");
let orderLenght = 0
let ProductId = 0
  const query = `
    query {
      orders(first: 250, query: "customer_id:${customerId} AND tag:\\"Shipping Pending\\"") {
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
    const response = await fetch(`https://${shop}/admin/api/2024-10/graphql.json`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Access-Token": accessToken,
      },
      body: JSON.stringify({ query }),
    });

    const data = await response.json();
    const orders = data.data.orders.edges.length;

    orderLenght = orders
  } catch (err) {
    console.log(err, "error");
  }



  const query2 = `
  mutation {
    productCreate(input: {
      title: "Shipping For ${orderLenght} Orders ",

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
  const response = await fetch(`https://${shop}/admin/api/2024-10/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": accessToken,
    },
    body: JSON.stringify({ query: query2 }),
  });

  const data = await response.json();
  const productId = data?.data?.productCreate?.product?.id
  ProductId = productId
  console.log(data?.data , "data");

} catch (err) {
  console.log(err, "error");
}

const addVariantQuery = `
  mutation {
    productVariantsBulkCreate(productId: "${ProductId}", variants: [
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
  const response = await fetch(`https://${shop}/admin/api/2024-10/graphql.json`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Access-Token": accessToken,
    },  
    body: JSON.stringify({ query: addVariantQuery }),
  });

  const data = await response.json();
  const PRice = data
console.log(PRice?.data?.productVariantsBulkCreate , "PRice");

} catch (err) {
  console.log(err, "error");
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
      "Content-Type": "text/html",
    },
  });
};
