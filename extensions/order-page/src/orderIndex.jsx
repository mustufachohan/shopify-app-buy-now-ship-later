import React, { useEffect, useState } from "react";
import {
  Page,
  Button,
  reactExtension,
  useApi,
} from "@shopify/ui-extensions-react/customer-account";

import { useNavigate } from "@remix-run/react";

export default reactExtension(
  "customer-account.order-index.block.render",
  () => <App />,
);

function App() {
  const { navigation } = useApi();
  const [customerid, setCustomerid] = useState();
  const [shop, setShop] = useState();
  const id = customerid?.split("/").pop();
  // const appUrl = process.env.SHOPIFY_APP_URL;
  // console.log({ appUrl });

  const withoutProtocol = shop?.replace("https://", "");
  console.log(withoutProtocol);

  useEffect(() => {
    const fetchCustomers = async () => {
      const url = "shopify://customer-account/api/unstable/graphql.json";

      const query = `
        {
            customer {
            firstName
            lastName
            id
            phoneNumber {
              phoneNumber
            }
          }
        }
      `;

      const options = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query }),
      };

      try {
        const response = await fetch(url, options);
        const result = await response.json();

        console.log(result, "its a result");
        setCustomerid(result?.data?.customer?.id);
      } catch (error) {
        console.error("Error fetching customers:", error);
      }
    };

    fetchCustomers();
    const fetchShopName = async () => {
      const url = "shopify://customer-account/api/unstable/graphql.json";
      const query2 = `{
        shop {
          name
          url
        }
      } `;

      const options = {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query: query2 }),
      };

      try {
        const response = await fetch(url, options);
        const result = await response.json();

        setShop(result?.data?.shop?.url);

        console.log(result, "its a result of shop");
      } catch (error) {
        console.error("Error fetching customers:", error);
      }
    };
    fetchShopName();
  }, []);
  const checkout = async () => {
    const url = `https://story-stan-tcp-functioning.trycloudflare.com/api/shipNow/${id}/${withoutProtocol}`;

    try {
      const response = await fetch(url);
      const result = await response.json();

      console.log(result, "its a result");
      navigation.navigate(result?.redirectTo);
    } catch (error) {
      console.error("Error fetching customers:", error);
    }
  };

  return (
    <Page
      title="Orders History"
      subtitle="Confirmed Orders"
      primaryActionLabel="Manage"
      primaryAction={
        <Button onPress={checkout}>Ship Pending Orders Now Shipping</Button>
      }
    ></Page>
  );
}
