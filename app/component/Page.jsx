import { useEffect, useState } from "react";
import { Card, BlockStack, Select, TextField, Button } from "@shopify/polaris";

const ConditionSettings = () => {
  const conditionTypes = [
    { label: "Weight", value: "weight" },
    { label: "Total Price", value: "totalPrice" },
    { label: "Quantity", value: "quantity" },
  ];

  const [conditions, setConditions] = useState([
    { type: "weight", value: "", discount: "" },
  ]);
  const [loading, setLoading] = useState(false);

  const addCondition = () => {
    setConditions([...conditions, { type: "weight", value: "", discount: "" }]);
  };

  const removeCondition = (index) => {
    setConditions(conditions.filter((_, i) => i !== index));
  };

  const updateCondition = (index, field, value) => {
    const newConditions = [...conditions];
    newConditions[index][field] = value;
    setConditions(newConditions);
  };

  useEffect(() => {
    fetch("/api/createConditions")
      .then((res) => res.json())
      .then((res) => setConditions(res?.allConditions))
      .catch((err) => console.log(err));
  }, []);

  console.log(conditions, "conditions");
  const handleApplyConditions = async () => {
    setLoading(true);
    const formData = new FormData();
    formData.append("conditions", JSON.stringify(conditions));

    try {
      const response = await fetch(`/api/createConditions`, {
        method: "POST",
        body: formData,
      });

      const result = await response.json();
      if (result.success) {
        shopify.toast.show(result?.success);
      } else {
        shopify.toast.show({ isError: result?.error });
      }
    } catch (error) {
      console.error("Request failed:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card title="Set Conditions for Discounts" sectioned>
      <div
        style={{ display: "flex", justifyContent: "end", marginTop: "1rem" }}
      >
        <Button
          variant="primary"
          loading={loading}
          onClick={handleApplyConditions}
        >
          Apply Conditions
        </Button>
      </div>
      {conditions.map((condition, index) => (
        <BlockStack key={index} spacing="loose">
          <Select
            label="Condition Type"
            options={conditionTypes}
            value={condition.type}
            onChange={(value) => updateCondition(index, "type", value)}
          />

          <TextField
            label={
              condition.type === "weight"
                ? "Weight (kg)"
                : condition.type === "totalPrice"
                  ? "Total Price ($)"
                  : "Quantity"
            }
            type="number"
            value={condition.value}
            onChange={(value) => updateCondition(index, "value", value)}
          />

          <TextField
            label="Discount (%)"
            type="number"
            value={condition.discount}
            onChange={(value) => updateCondition(index, "discount", value)}
          />

          <div style={{ marginTop: "1rem", marginBottom: "1rem" }}>
            <Button destructive onClick={() => removeCondition(index)}>
              Remove
            </Button>
          </div>
        </BlockStack>
      ))}

      <Button primary onClick={addCondition}>
        Add Condition
      </Button>
    </Card>
  );
};

export default ConditionSettings;
