import {
  Page,
  BlockStack,
  TextBlock,
  Button,
  reactExtension,
} from '@shopify/ui-extensions-react/customer-account';
import React, { useEffect, useState } from 'react';

export default reactExtension('customer-account.page.render', () => <OrderIndexPage />);

function OrderIndexPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  
  return (
    <Page
      title="Order Index"
      subtitle="Your recent orders"
      primaryAction={<Button onPress={() => {}}>Refresh</Button>}
    >
      <BlockStack>
        <BlockStack spacing="loose">
          <TextBlock>Order Name</TextBlock>
          <TextBlock>Total Price</TextBlock>
          <TextBlock>Created At</TextBlock>
        </BlockStack>
        {orders.map(({ node }) => (
          <BlockStack key={node.id} spacing="loose">
            <TextBlock>{node.name}</TextBlock>
            <TextBlock>
              {node.totalPriceSet.shopMoney.amount} {node.totalPriceSet.shopMoney.currencyCode}
            </TextBlock>
            <TextBlock>{new Date(node.createdAt).toLocaleDateString()}</TextBlock>
          </BlockStack>
        ))}
      </BlockStack>
    </Page>
  );
}
