import {
  BlockStack,
  reactExtension,
  TextBlock,
  Banner,
  useApi
} from "@shopify/ui-extensions-react/customer-account";

export default reactExtension(
  "customer-account.order-index.block.render",
  () => <TopBAnner />
);

function TopBAnner() {
  const { i18n } = useApi();

  return (
    <Banner>
      <BlockStack>
        <TextBlock  >

          helloss
        </TextBlock>
      </BlockStack>
    </Banner>
  );
}
