import React, { useEffect, useState } from 'react';
import {
  Page,
  Button,
  reactExtension,
} from '@shopify/ui-extensions-react/customer-account';
import { useShop } from '@shopify/ui-extensions-react/customer-account';
export default reactExtension('customer-account.order-index.block.render', () => <App />);

function App() {


  return (
    <Page
      title={`Orders`}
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
