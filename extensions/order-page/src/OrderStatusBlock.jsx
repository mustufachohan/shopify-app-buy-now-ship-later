import {
  BlockStack,
  reactExtension,
  TextBlock,
  Banner,
  useApi
} from "@shopify/ui-extensions-react/customer-account";

export default reactExtension(
  "customer-account.order-status.block.render",
  () => <PromotionBanner />
);

function PromotionBanner() {
  const { i18n } = useApi();


  if (loading) {
    return <TextBlock>Loading...</TextBlock>;
  }

  return (
    <>
    <Banner>
    <BlockStack>
      <TextBlock>

        {i18n.translate("earnPoints")}
      </TextBlock>
    </BlockStack>
  </Banner>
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
        </>
  );
}
