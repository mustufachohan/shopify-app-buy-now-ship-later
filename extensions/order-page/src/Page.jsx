import React, { useEffect, useState } from 'react';
import {
  Page,
  Button,
  reactExtension,
} from '@shopify/ui-extensions-react/customer-account';
import { useShop } from '@shopify/ui-extensions-react/customer-account';
export default reactExtension('customer-account.order-status.block.render', () => <Page />);

export function Page() {
  const [ordersCount, setOrdersCount] = useState(0);
const {name} = useShop()
  useEffect(() => {
    async function fetchOrdersCount() {
      const query = `
        query GetOrdersCount {
          orders(first: 1) {
            edges {
              node {
                id
              }
            }
          }
        }
      `;

      const response = await fetch(`https://${name}/admin/api/2024-10/graphql.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': process.env.SHOPIFY_ACCESS_TOKEN,
        },
        body: JSON.stringify({ query }),
      });

      const data = await response.json();
      const count = data.data.orders.edges.length;
      setOrdersCount(count);
    }

    fetchOrdersCount();
  }, []);

  return (
    <Page
      title={`Orders Count: ${ordersCount}`}
      subtitle="Confirmed Orders"
      secondaryAction={<Button accessibilityLabel="Button" onPress={() => {}} />}
      primaryActionLabel="Manage"
      primaryAction={
        <>
          <Button onPress={() => {}}>SHIP NOW</Button>
        </>
      }
    >
      Content
    </Page>
  );
}
