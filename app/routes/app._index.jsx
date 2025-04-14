import { useEffect, useState } from "react";
import { json, useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import {
  Page,
  Layout,
  Text,
  Card,
  Button,
  BlockStack,
  Box,
  List,
  Link,
  InlineStack,
  InlineGrid,
  SkeletonDisplayText,
  Bleed,
  Divider,
  SkeletonBodyText,
  TextField,
  useBreakpoints,
  Select,
  Badge,
  Spinner,
  Icon,
  Modal,
  TextContainer,
  FullscreenBar,
  ButtonGroup,
  Popover,
  ActionList,
  Banner,
  Tooltip,
} from "@shopify/polaris";

import { authenticate } from "../shopify.server.js";
import { AlertCircleIcon } from "@shopify/polaris-icons";
import ConditionSettings from "../component/Page.jsx";
import prisma from "../db.server.js";

export const loader = async ({ request }) => {
  try {
    const { session, admin } = await authenticate.admin(request);
    if (!session) throw new Error("Session not found");

    const { shop } = session;
    console.log(shop, "shop")
    if(!shop){
      return json({message:"shop is null"})
    }
    // const existingMethodSetup = await prisma?.session?.findUnique({
    //   where: { shop },
    // });
    const getPricingpalain = await prisma.plan.findFirst({ where: { userId: session.id } })

    const sessionData = await prisma.session.findFirst({ where: { shop } });

    const response = await admin.graphql(`
      query GetDeliveryProfiles {
        deliveryProfiles(first: 10) {
          edges {
            node {
              id
              name
              default
              profileLocationGroups {
                locationGroup { id }
                locationGroupZones(first: 250) {
                  edges {
                    node {
                      zone { id name }
                      methodDefinitions(first: 10) {
                        edges {
                          node { id name rateProvider { __typename } }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }`);

    if (!response.ok) {
      console.error("GraphQL Request Failed:", response);
      throw new Error("Failed to fetch delivery profiles");
    }

    const { data, errors } = await response.json();
    if (errors) {
      console.error("GraphQL Errors:", errors);
      throw new Response("GraphQL Error: " + JSON.stringify(errors), {
        status: 500,
      });
    }

    if (!data?.deliveryProfiles) {
      throw new Response("No delivery profiles found", { status: 404 });
    }

    return json({
      isConfigured: Boolean(
        sessionData.methodName && sessionData.baseShippingCharges,
      ),
      baseShippingCharges: sessionData.baseShippingCharges,
      methodName: sessionData.methodName,
      deliveryProfiles: data.deliveryProfiles,
      getPricingpalain: getPricingpalain,
      AfterBilingOrdersStatus: sessionData.AfterBilingOrderStatus,
      OrderStatusAfterShipping: sessionData.OrderStatusAfterShipping,

    });
  } catch (error) {
    console.error("Loader error:", error);
    return json({
      message: "Error in Setup",
      success: false,
      error: error.message,
    });
  }
};

export const action = async ({ request }) => {
  const { session, admin } = await authenticate.admin(request);
  const { shop } = session;
  const formData = await request.formData();
  const shippingMethod = formData.get("ShippingMethodName");
  const baseShippingPrice = formData.get("baseShippingPrice");
  const selectedProfile = formData.get("selectedProfile");
  const UpdateShippingDefenation = formData.get("UpdateShippingDefenation");
  const orderStatusName = formData.get("OrderStatus")
  const AfterBilingOrderStatus = formData.get("AfterBilingOrderStatus")
  const OrderStatusAfterShipping = formData.get("OrderStatusAfterShipping")

  let profiles = [];

  try {
    profiles = JSON.parse(selectedProfile || "[]");
    if (!Array.isArray(profiles))
      throw new Error("Parsed selectedProfile is not an array.");
  } catch (error) {
    console.error("Invalid JSON in selectedProfile:", selectedProfile, error);
    return json(
      { success: false, error: "Invalid selected profile format" },
      { status: 400 },
    );
  }

  const updateProfiles = async (profilesToUpdate) => {
    return await Promise.all(
      profilesToUpdate.map(async (profile) => {
        if (!profile?.profileLocationGroups) {
          console.error("Missing profileLocationGroups for profile:", profile);
          return null;
        }

        const variables = {
          id: profile.id,
          profile: {
            locationGroupsToUpdate: profile.profileLocationGroups.map(
              (group) => ({
                id: group.locationGroup.id,
                zonesToUpdate: (group?.locationGroupZones?.edges || []).map(
                  (zoneEdge) => ({
                    id: zoneEdge.node.zone.id,
                    ...(UpdateShippingDefenation
                      ? {
                        methodDefinitionsToUpdate:
                          zoneEdge?.node?.methodDefinitions?.edges?.map(
                            (methodEdge) => ({
                              id: methodEdge.node.id,
                              name: shippingMethod,
                              rateDefinition: {
                                price: { amount: 0.0, currencyCode: "USD" },
                              },
                            }),
                          ),
                      }
                      : {
                        methodDefinitionsToCreate: [
                          {
                            name: shippingMethod,
                            rateDefinition: {
                              price: { amount: 0.0, currencyCode: "USD" },
                            },
                          },
                        ],
                      }),
                  }),
                ),
              }),
            ),
          },
        };

        try {
          const data = await admin.graphql(
            `#graphql
            mutation UpdateDeliveryProfile($id: ID!, $profile: DeliveryProfileInput!) {
              deliveryProfileUpdate(id: $id, profile: $profile) {
                profile { id name }
                userErrors { field message }
              }
            }`,
            { variables: variables },
          );

          if (
            data?.errors ||
            data?.data?.deliveryProfileUpdate?.userErrors?.length > 0
          ) {
            console.error(
              "Mutation Errors:",
              data?.errors || data?.data?.deliveryProfileUpdate?.userErrors,
            );
            return {
              success: false,
              errors:
                data?.errors || data?.data?.deliveryProfileUpdate?.userErrors,
            };
          } else {
            await prisma.session.update({
              where: { shop },
              data: {
                methodName: shippingMethod,
                baseShippingCharges: Number(baseShippingPrice),
                orderStatus: orderStatusName,
                AfterBilingOrderStatus: AfterBilingOrderStatus,
                OrderStatusAfterShipping: OrderStatusAfterShipping

              },
            });
            return {
              success: true,
              profile: data?.data?.deliveryProfileUpdate?.profile,
            };
          }
        } catch (error) {
          console.error("Error updating profile:", profile?.id, error);
          return { success: false, error: error?.message };
        }
      }),
    );
  };

  if (profiles.length > 0) {
    return json({ success: true, results: await updateProfiles(profiles) });
  } else {
    console.log("No profiles provided. Fetching profiles...");

    const queryProfiles = `#graphql
      query GetDeliveryProfiles {
        deliveryProfiles(first: 10) {
          edges {
            node {
              id name
              profileLocationGroups {
                locationGroup { id }
                locationGroupZones(first: 10) {
                  edges { node { zone { id name } methodDefinitions(first: 10) {
                        edges {
                          node { id name rateProvider { __typename } }
                        }
                      } } }
                }
              }
            }
          }
        }
      }`;

    try {
      const profilesResponse = await admin.graphql(queryProfiles);

      const profilesData = (await profilesResponse.json())?.data
        ?.deliveryProfiles?.edges;

      if (profilesData?.length === 0) {
        console.warn("No delivery profiles found in Shopify.");
        return json(
          { success: false, error: "No delivery profiles found" },
          { status: 404 },
        );
      }

      return json({
        message: "SuccessFully Added",
        success: true,
        results: await updateProfiles(profilesData?.map((p) => p.node)),
      });
    } catch (error) {
      console.error("Error fetching delivery profiles:", error);
      return json({ success: false, error: error.message }, { status: 500 });
    }
  }
};

export default function Index() {
  const fetcher = useFetcher();
  const [ShippingMethodName, setShppingMethodName] = useState();
  const [PerCentage, setPerCentage] = useState();
  const [baseShippingPrice, setBaseShippingPrice] = useState();

  const [OrderStatus, setOrderStatus] = useState("Shipping Pending");
  const [AfterBilingOrderStatus, setAfterBilingOrderStatus] = useState("Dispatch");
  const [ShippedOrderStatus, setShippedOrderStatus] = useState('Shipped Order');
  console.log(OrderStatus, "ORderStatus");

  const [selected, setSelected] = useState([]);
  const [selectedZones, setSelectedZones] = useState([]);
  const [selectedProfileData, setSelectedDataOfProfile] = useState();
  const isLoading =
    fetcher.state === "loading" || fetcher.state === "submitting";
  const [popoverActive, setPopoverActive] = useState(false);

  const [selectedChannel, setSelectedChannel] = useState(
    "Select Sales Channel",
  );

  const handleSelection = (channel) => {
    setSelectedChannel(channel);
    setPopoverActive(false);
  };

  const { deliveryProfiles, getPricingpalain, isConfigured, methodName, baseShippingCharges, OrderStatusAfterShipping, AfterBilingOrdersStatus } =
    useLoaderData();
  console.log(OrderStatusAfterShipping, "OrderStatusAfterShipping");

  const [Profiles, setProfiles] = useState();
  const [profileData, setProfilesData] = useState([]);
  const [updateSHippingDefination, setUpdateSHippingDefination] =
    useState(true);

  const getSelectedPRofileData = Profiles?.filter((profile) =>
    selected?.some((item) => item?.id === profile?.node?.id),
  );

  if (getSelectedPRofileData) {
    const profileLocationGroups =
      getSelectedPRofileData?.flatMap(
        (profile) => profile.node?.profileLocationGroups,
      ) || [];

    var allZones = profileLocationGroups.flatMap(
      (group) =>
        group?.locationGroupZones?.edges?.map((zoneEdge) => ({
          id: zoneEdge.node.zone.id,
          name: zoneEdge.node.zone.name,
          methods: zoneEdge.node.methodDefinitions.edges.map((method) => ({
            id: method.node.id,
            name: method.node.name,
          })),
        })) || [],
    );
  }

  useEffect(() => {
    setShppingMethodName(methodName);
    setBaseShippingPrice(baseShippingCharges);

  }, [methodName]);
  useEffect(() => {
    setAfterBilingOrderStatus(AfterBilingOrdersStatus)
    setShippedOrderStatus(OrderStatusAfterShipping)
  }, [OrderStatusAfterShipping])

  const [active, setActive] = useState(false);

  useEffect(() => {
    if (deliveryProfiles) {
      setProfiles(deliveryProfiles?.edges);

      deliveryProfiles?.edges?.forEach((item) => {
        setProfilesData(item?.node?.profileLocationGroups);
      });
    }
  }, [deliveryProfiles]);



  const handleUpdate = () => {
    if (!ShippingMethodName) {
      setActive(true);

      return;
    }

    const formData = new FormData();
    formData.append("selectedProfile", JSON.stringify(selected));
    formData.append("selectedZones", selectedZones);
    formData.append("baseShippingPrice", baseShippingPrice);
    formData.append("ShippingMethodName", ShippingMethodName);
    formData.append("UpdateShippingDefenation", updateSHippingDefination);
    formData.append("OrderStatusAfterShipping", ShippedOrderStatus)
    formData.append("AfterBilingOrderStatus", AfterBilingOrderStatus)


    fetcher.submit(formData, {
      method: "POST",
      encType: "multipart/form-data",
    });
  };

  const saveInitialConfig = () => {
    const formData = new FormData();
    formData.append(
      "selectedProfile",
      selected ? JSON.stringify(selected) : JSON.stringify(Profiles[0].node),
    );
    formData.append("ShippingMethodName", ShippingMethodName);
    formData.append("baseShippingPrice", baseShippingPrice);
    formData.append("OrderStatus", OrderStatus);
    formData.append("OrderStatusAfterShipping", ShippedOrderStatus)
    formData.append("AfterBilingOrderStatus", AfterBilingOrderStatus)

    fetcher.submit(formData, {
      method: "POST",
      encType: "multipart/form-data",
    });
  };

  const [getSelectedPRofileDatas, setGetSelectedProfileData] = useState([]);
  const deleteTt = (itemId) => {
    const updatedSelected = selected?.filter((id) => id !== itemId);
    setSelected(updatedSelected);

    const updatedProfiles = getSelectedPRofileData?.filter(
      (profile) => profile.node.id !== itemId,
    );
    setGetSelectedProfileData(updatedProfiles);
  };
  const navigate = useNavigate()
  // useEffect(() => {
  //   if (!getPricingpalain || Object.keys(getPricingpalain).length === 0) {
  //     navigate('/app/pricing');
  //   }

  // }, [getPricingpalain, navigate]);
  console.log(getPricingpalain, "getPricingpalain22");

  // useEffect(() => {
  //   console.log(selected);
  // }, [selected]);

  return (
    <>

      <Page title="Settings">
        {isLoading ? (
          <BlockStack gap={{ xs: "800", sm: "400" }}>
            <InlineGrid columns={{ xs: "1fr", md: "2fr 5fr" }} gap="400">
              <Box
                as="section"
                paddingInlineStart={{ xs: 400, sm: 0 }}
                paddingInlineEnd={{ xs: 400, sm: 0 }}
              >
                <BlockStack gap="400">
                  <Text as="h3" variant="headingMd">
                    Settings
                  </Text>
                  <Text as="p" variant="bodyMd">
                    Setup Shipping Methods
                  </Text>
                </BlockStack>
              </Box>

              <Card roundedAbove="sm">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Spinner accessibilityLabel="Loading" size="large" />
                </div>
              </Card>
            </InlineGrid>
          </BlockStack>
        ) : (
          <BlockStack gap={{ xs: "800", sm: "400" }}>
            <InlineGrid columns={{ xs: "1fr", md: "2fr 5fr" }} gap="400">
              <Box
                as="section"
                paddingInlineStart={{ xs: 400, sm: 0 }}
                paddingInlineEnd={{ xs: 400, sm: 0 }}
              >
                <BlockStack gap="400">
                  <Text as="h3" variant="headingMd">
                    Settings
                  </Text>
                  <Text as="p" variant="bodyMd">
                    Setup Shipping Methods
                  </Text>
                </BlockStack>
              </Box>
              <Card roundedAbove="sm">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "20px",
                  }}
                >
                  {Profiles && Profiles.length && (
                    <Select
                      options={[
                        { value: "", label: "Select Profile", disabled: true }, // Default option
                        ...Profiles?.map((profile) => ({
                          value: profile.node.id,
                          label: profile.node.name,
                        })),
                      ]}
                      onChange={(selectedId) =>
                        setSelected((prev) =>
                          prev.some((item) => item.id === selectedId)
                            ? prev.filter((item) => item.id !== selectedId)
                            : [
                              ...prev,
                              Profiles.find(
                                (profile) => profile.node.id === selectedId,
                              )?.node,
                            ],
                        )
                      }
                      value={selected?.[0]?.id || ""}
                    />
                  )}
                  <Button
                    variant="primary"
                    // loading={loading}
                    onClick={handleUpdate}
                  >
                    Save
                  </Button>
                </div>
                <BlockStack gap="400">
                  <TextField
                    value={ShippingMethodName}
                    onChange={(e) => setShppingMethodName(e)}
                    placeholder="eg: Buy now Ship later"
                    label="Name of shipping method"
                  />
                  <TextField
                    label="Base shipping price"
                    type="number"
                    value={baseShippingPrice}
                    onChange={(e) => setBaseShippingPrice(e)}
                    prefix={
                      <Tooltip
                        content={
                          <Text fontWeight="bold">
                            Configure a base price for each pending order
                          </Text>
                        }
                      >
                        <Icon source={AlertCircleIcon} />
                      </Tooltip>
                    }
                  />
                  <TextField
                    label="Order Status After Shipping "
                    type="text"
                    value={AfterBilingOrderStatus}
                    onChange={(e) => setAfterBilingOrderStatus(e)}
                    prefix={
                      <Tooltip
                        content={
                          <Text fontWeight="bold">
                            Configure a base price for each pending order
                          </Text>
                        }
                      >
                        <Icon source={AlertCircleIcon} />
                      </Tooltip>
                    }
                  />
                  <TextField
                    label="Order Status After Shipping Order"
                    type="text"
                    value={ShippedOrderStatus}
                    onChange={(e) => setShippedOrderStatus(e)}
                    prefix={
                      <Tooltip
                        content={
                          <Text fontWeight="bold">
                            Configure a base price for each pending order
                          </Text>
                        }
                      >
                        <Icon source={AlertCircleIcon} />
                      </Tooltip>
                    }
                  />
                </BlockStack>
              </Card>
            </InlineGrid>

            <InlineGrid columns={{ xs: "1fr", md: "2fr 5fr" }} gap="400">
              <Box
                as="section"
                paddingInlineStart={{ xs: 400, sm: 0 }}
                paddingInlineEnd={{ xs: 400, sm: 0 }}
              >
                <BlockStack gap="400">
                  <Text as="h3" variant="headingMd">
                    Conditions
                  </Text>
                  <Text as="p" variant="bodyMd">
                    Setup shipping fee conditions
                  </Text>
                </BlockStack>
              </Box>
              <ConditionSettings />
            </InlineGrid>

            <InlineGrid columns={{ xs: "1fr", md: "2fr 5fr" }} gap="400">
              <Box
                as="section"
                paddingInlineStart={{ xs: 400, sm: 0 }}
                paddingInlineEnd={{ xs: 400, sm: 0 }}
              >

              </Box>
              <Card roundedAbove="sm">
                <BlockStack gap="400">
                  {/* Corrected Popover */}

                </BlockStack>
              </Card>
            </InlineGrid>
          </BlockStack>
        )}
        <div style={{ marginBottom: "100px" }}></div>
        <Modal
          open={active}
          onClose={() => setActive(false)}
          title="Select Profile"
          primaryAction={{
            content: "acknowledge",
            disabled: Boolean(ShippingMethodName),
            onAction: () => setActive(false),
          }}
        // secondaryActions={[
        //   {
        //     content: "Learn more",
        //     onAction: () => setActive(false),
        //   },
        // ]}
        >
          <Modal.Section>
            <TextContainer>
              <p>Define Shipping Method.</p>
            </TextContainer>
          </Modal.Section>
        </Modal>
      </Page>
      <Modal
        title="configure delivery option"
        open={!isConfigured && fetcher.state !== "submitting"}
        primaryAction={{
          content: "Save",
          disabled: !Boolean(ShippingMethodName),
          loading: fetcher.state === "loading",
          onAction: saveInitialConfig,
        }}
      >
        <Banner title="Delivery method configuration is necessary"></Banner>
        <Card>
          <BlockStack gap={"200"}>
            <Select
              label="Shipping Profile"
              onChange={(e) => setSelected(e.target.value)}
              options={Profiles?.map((profile) => ({
                label: profile.node.name,
                value: profile.node,
              }))}
            ></Select>
            <TextField
              label="Name your Shipping method"
              value={ShippingMethodName}
              onChange={(e) => setShppingMethodName(e)}
              placeholder="eg: Buy now Ship later"
            />
            <TextField
              label="Base shipping price"
              type="number"
              value={baseShippingPrice}
              onChange={(e) => setBaseShippingPrice(e)}
              prefix={
                <Tooltip
                  content={
                    <Text fontWeight="bold">
                      Configure a base price for each pending order
                    </Text>
                  }
                >
                  <Icon source={AlertCircleIcon} />
                </Tooltip>
              }
            />
            <TextField
              label="Initial Order Status"
              placeholder="e.g., Shipping Pending"
              value={OrderStatus}
              onChange={(e) => setOrderStatus(e)}
            />

            <TextField
              label="Order Tage For Shipping Fee Order"
              placeholder="e.g., Order Shipped"
              value={ShippedOrderStatus}
              onChange={(e) => setShippedOrderStatus(e)}
            />

            <TextField
              label="Order Status For Shipping Fee Order"
              placeholder="e.g., Dispatch"
              value={AfterBilingOrderStatus}
              onChange={(e) => setAfterBilingOrderStatus(e)}
            />

          </BlockStack>
        </Card>
      </Modal>
    </>
  );
}
