import { json, redirect, useFetcher, useSearchParams } from "@remix-run/react";
import { useEffect } from "react";
import { Page, Card, Button, Layout, BlockStack, Text, Link } from "@shopify/polaris";
import { authenticate } from "../shopify.server";


export async function loader({ request }) {
  const { session, shop } = await authenticate.admin(request)

  return null
}
export async function action({ request }) {
  const { session, admin } = await authenticate.admin(request)
  const formData = await request.formData();
  const plan = JSON.parse(formData.get("plan"))
  console.log(plan, "plans");
  const { name, price, } = plan
  const { shop } = session
  console.log(shop, "shop");

  const Subscription = await admin.graphql(`
  mutation AppSubscriptionCreate {
    appSubscriptionCreate(
      name: "${name} Plan"
      returnUrl: "https://${shop}/admin/apps/buy-now-ship-late/confirm",
      lineItems: [
        {
          plan: {
            appRecurringPricingDetails: {
              price: { amount: 12 , currencyCode: USD },
              interval: EVERY_30_DAYS
            }
          }
        }
      ]
    ) {
      confirmationUrl
      appSubscription {
        id
      }
      userErrors {
        field
        message
      }
    }
  }
`);

 const subscriptionData =  await Subscription?.json();

  const responseData =    subscriptionData?.data?.appSubscriptionCreate;
console.log(responseData?.confirmationUrl , "url" );
redirect(responseData?.confirmationUrl)
  if (responseData?.confirmationUrl) {
    return json({ confirmationUrl: responseData.confirmationUrl });
  } else {
    console.error("Subscription Error:", responseData?.userErrors);

    return new Response(
      JSON.stringify({
        error: "Subscription creation failed.",
        details: responseData?.userErrors || "Unknown error occurred."
      }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }


}

export default function PricingTable() {
  const fetcher = useFetcher();
  const [searchParams] = useSearchParams();


  const plans = [
    { id: "starter", name: "Starter", price: "$12/mo", description: "100 Free Orders Per Month", extraFee: "$0.08 per extra order" },
    { id: "growth", name: "Growth", price: "$39/mo", description: "500 Free Orders Per Month", extraFee: "$0.07 per extra order" },
    { id: "hustler", name: "Hustler", price: "$69/mo", description: "1,000 Free Orders Per Month", extraFee: "$0.06 per extra order" },
    { id: "enterprise", name: "Enterprise", price: "$99/mo", description: "Unlimited Orders", extraFee: "No extra fee" },
  ];

  const handleSubscribe = (planId) => {
    const formData = new FormData()
    const plan = plans.find((plnn) => plnn.id === planId)



    formData.append("plan", JSON.stringify(plan))

    fetcher.submit(formData, {
      method: "POST",
      encType: "application/x-www-form-urlencoded",
    });
  };
  let url;
  console.log(url);

  useEffect(() => {
    if (fetcher?.data?.confirmationUrl) {
      url = fetcher?.data.confirmationUrl;
    }
  }, [fetcher?.data]);

  return (
    <Page title="Choose Your Plan" subtitle="Select the plan that best fits your needs">
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
        gap: "20px",
        padding: "20px"
      }}>
        {plans.map((plan) => (
          <div key={plan.id}>
            <Card>
              <div style={{
                padding: "20px",
                textAlign: "center",
                borderBottom: "1px solid #dfe3e8"
              }}>
                <Text variant="headingLg" as="h2">{plan.name}</Text>
                <div style={{ margin: "16px 0" }}>
                  <Text variant="heading2xl" as="p" fontWeight="bold">
                    {plan.price}
                  </Text>
                </div>
              </div>

              <div style={{ padding: "20px" }}>
                <BlockStack gap="4">
                  <div style={{ minHeight: "100px" }}>
                    <Text as="p" color="subdued">
                      {plan.description}
                    </Text>

                    <ul style={{
                      listStyle: "none",
                      padding: "16px 0",
                      margin: 0,
                      width: "100%"
                    }}>
                      <li style={{ padding: "8px 0" }}>
                        <Text as="span">✓ 24/7 Support</Text>
                      </li>
                      <li style={{ padding: "8px 0" }}>
                        <Text as="span">✓ Analytics Dashboard</Text>
                      </li>
                      <li style={{ padding: "8px 0" }}>
                        <Text as="span">✓ Automated Shipping</Text>
                      </li>
                    </ul>
                  </div>
                  <Link target="_blank" url={url ? url : ""}   >
                    <Button
                      primary={plan.id === "pro"}
                      fullWidth
                      onClick={() => handleSubscribe(plan.id)}
                    >
                      {plan.id === "pro" ? "Start free trial" : "Subscribe Now"}
                    </Button>
                  </Link>
                </BlockStack>
              </div>
            </Card>
          </div>
        ))}
      </div>
    </Page>
  );
}
