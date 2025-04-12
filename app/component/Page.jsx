import { useEffect, useState } from "react";
import {
  Card,
  BlockStack,
  Select,
  TextField,
  Button,
  Checkbox,
  Banner,
  Text,
  InlineStack,
} from "@shopify/polaris";
import { ArrowDownIcon, ArrowUpIcon, DeleteIcon } from "@shopify/polaris-icons";

const ConditionSettings = () => {

  const [constCondition, setConstCondition] = useState([])

  const [saveBtnDisabled, setSaveBtnDisabled] = useState(true)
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
    const newCondition = {
      type: "weight",
      value: "",
      discount: "",
      priority: conditions.length + 1, // Add it to the end
    };
    setConditions([...conditions, newCondition]);
  };


  const moveCondition = (index, direction) => {
    const newConditions = [...conditions];

    const targetIndex = direction === "up" ? index - 1 : index + 1;


    if (targetIndex < 0 || targetIndex >= newConditions.length) return;


    const temp = newConditions[index];
    newConditions[index] = newConditions[targetIndex];
    newConditions[targetIndex] = temp;


    newConditions.forEach((cond, i) => {
      cond.priority = newConditions.length - i;
    });

    setConditions(newConditions);
  };

  useEffect(() => {
    if (!areConditionsEqual(conditions, constCondition)) {
      setSaveBtnDisabled(false);
    } else {
      setSaveBtnDisabled(true);
    }
  }, [conditions, constCondition]);



  const removeCondition = (index) => {
    const updatedConditions = conditions.filter((_, i) => i !== index);


    const reIndexed = updatedConditions.map((cond, i) => ({
      ...cond,
      priority: i + 1,
    }));

    setConditions(reIndexed);
  };

  const updateCondition = (priority, field, value) => {
    const newConditions = [...conditions];
    newConditions.find(cond => cond.priority == priority)[field] = value;


    setConditions(newConditions);
  };

  const areConditionsEqual = (a, b) => {
    if (a.length !== b.length) return false;

    return a.every((cond, i) => {
      const other = b[i];
      return (
        cond.type === other.type &&
        cond.value === other.value &&
        cond.discount === other.discount &&
        cond.priority === other.priority
      );
    });
  };


  useEffect(() => {
    fetch("/api/createConditions")
      .then((res) => res.json())
      .then((res) => {
        const sortedCondition = [...(res?.allConditions || [])].sort(
          (a, b) => a.priority - b.priority
        );
        setConditions(sortedCondition);
        setConstCondition(JSON.parse(JSON.stringify(sortedCondition)));
      })
      .catch((err) => console.log(err));
  }, []);




  console.log(conditions)

  // console.log(conditions, "conditions");

  const handleApplyConditions = async () => {
    setLoading(true);
    const formData = new FormData();
    formData.append("conditions", JSON.stringify(conditions || []));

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
      setSaveBtnDisabled(true)
    }
  };

  return (
    <Card title="Set Conditions for Discounts" sectioned>
      <div
        style={{ display: "flex", justifyContent: "end", marginTop: "1rem", marginBottom: "1rem" }}
      >
        <Button
          variant="primary"
          disabled={saveBtnDisabled}
          loading={loading}
          onClick={handleApplyConditions}
        >
          Apply Conditions
        </Button>
      </div>
      <Banner tone="info" title="Condition Priority">
        <p>The priority of each condition determines the order in which they are applied.</p>
      </Banner>
      {[...conditions]
        .sort((a, b) => a.priority - b.priority)
        .map((condition, index) => (
          <div key={index} style={{ position: "relative", paddingBlock: "30px" }}>
            <BlockStack gap="200">
              <Select
                label="Condition Type"
                options={conditionTypes}
                value={condition.type}
                onChange={(value) => updateCondition(condition.priority, "type", value)}
              />
              <TextField
                label={
                  condition.type === "weight"
                    ? "Weight (kg)"
                    : condition.type === "totalPrice"
                      ? "Total Price ($)"
                      : "Quantity"
                }
                prefix={">="}
                type="number"
                value={condition.value}
                onChange={(value) => updateCondition(condition.priority, "value", value)}
              />
              <TextField
                label="Discount (%)"
                type="number"
                disabled={String(condition.discount) === "100"}
                value={condition.discount}
                onChange={(value) => updateCondition(condition.priority, "discount", value)}
              />
              <Checkbox
                label="Free Shipping"
                checked={String(condition.discount) === "100"}
                onChange={(checked) =>
                  updateCondition(condition.priority, "discount", checked ? "100" : "")
                }
              />
              <div
                style={{
                  marginTop: "1rem",
                  marginBottom: "1rem",
                  position: "absolute",
                  top: "0",
                  right: "0",
                  zIndex: 99,
                }}
              >
                <InlineStack align="space-between" blockAlign="center" gap={300}>
                  <Text as="span">{condition.priority}/{conditions.length}</Text>
                  <Button disabled={index == 0} icon={ArrowUpIcon} onClick={() => moveCondition(index, "up")} />
                  <Button disabled={condition.priority >= conditions.length} icon={ArrowDownIcon} onClick={() => moveCondition(index, "down")} />
                  <Button
                    tone="critical"
                    onClick={() => removeCondition(index)}
                    icon={DeleteIcon}
                  />
                </InlineStack>
              </div>
            </BlockStack>
          </div>
        ))}
      <div style={{
        marginTop:"1rem"
      }} >

        <Button primary onClick={addCondition}>
          Add Condition
        </Button>
      </div>
    </Card>
  );
};

export default ConditionSettings;
