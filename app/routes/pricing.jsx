import { useFetcher, useSearchParams } from "@remix-run/react";
import { useEffect } from "react";

export default function PricingTable() {
  const fetcher = useFetcher();
  const [searchParams] = useSearchParams();
  const shop = searchParams.get("shop");

  const plans = [
    { id: "basic", name: "Basic Plan", price: "$10/month", description: "100 Orders Per Month" },
    { id: "pro", name: "Pro Plan", price: "$50/month", description: "500 Orders Per Month" },
    { id: "unlimited", name: "Unlimited Plan", price: "$100/month", description: "Unlimited Orders" },
  ];

  const handleSubscribe = (planId) => {
    fetcher.submit(
      { plan: planId },
      { method: "post", action: "/subscription" }
    );
  };

  // 🛠️ Agar `confirmationUrl` mile, to usko automatic redirect karein
  useEffect(() => {
    if (fetcher.data?.confirmationUrl) {
      window.location.href = fetcher.data.confirmationUrl;
    }
  }, [fetcher.data]);

  return (
    <div>
      <h1>Choose Your Subscription Plan</h1>
      <div style={{ display: "flex", gap: "20px" }}>
        {plans.map((plan) => (
          <div key={plan.id} style={{ border: "1px solid #ccc", padding: "20px", borderRadius: "8px" }}>
            <h2>{plan.name}</h2>
            <p>{plan.description}</p>
            <p><strong>{plan.price}</strong></p>
            <button onClick={() => handleSubscribe(plan.id)}>Subscribe Now</button>
          </div>
        ))}
      </div>
    </div>
  );
}
