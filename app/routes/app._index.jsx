import { useEffect } from "react";
import { json, useFetcher, useLoaderData } from "@remix-run/react";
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
} from "@shopify/polaris";
import { TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";

import {
  DuplicateIcon

} from '@shopify/polaris-icons';
import {
  ArchiveIcon
} from '@shopify/polaris-icons';
import {
  DeleteIcon
} from '@shopify/polaris-icons';
import { useState } from "react";
export const loader = async ({ request }) => {
  const { session, admin } = await authenticate.admin(request);

  try {
    const response = await admin.graphql(
      `#graphql
          query GetDeliveryProfiles {
    deliveryProfiles(first: 10) {
      edges {
        node {
          id
          name
          default
          profileLocationGroups {
  locationGroup {
            id
            }
  locationGroupZones(first: 250) {
          edges {
            node {

              zone {
                id
                name

              }

              methodDefinitions(first: 10) {
                edges {
                  node {
                    id
                    name

                  rateProvider{
                    __typename
                  }

                  }
                }
              }
            }
          }
        }
          }
        }
      }
    }
  }
  `
  );
  const deliveryProfiles =  await response
if(deliveryProfiles){

  return json({ deliveryProfiles });
}




  } catch (error) {
    console.error("Error fetching delivery profiles:", error.graphQLErrors);
    throw new Response("Failed to fetch delivery profiles", { status: 500 });
  }


};


export const action = async ({ request }) => {
  const { session, admin } = await authenticate.admin(request);

  const fetchZonesQuery = `
    query GetZonesForProfiles($profileId: ID!) {
      deliveryProfile(id: $profileId) {
        profileLocationGroups {
          locationGroup {
            id
            locationGroupZones(first: 250) {
              edges {
                node {
                  zone {
                    id
                    name
                  }
                }
              }
            }
          }
        }
      }
    }
  `;

  const updateMutation = `
    mutation UpdateDeliveryProfile($id: ID!, $profile: DeliveryProfileInput!) {
      deliveryProfileUpdate(id: $id, profile: $profile) {
        profile {
          id
          name
        }
        userErrors {
          field
          message
        }
      }
    }
  `;

  try {
    const formData = await request.json();
    const { profileId, shippingMethodName } = formData;

    console.log(profileId, "profileId");
    const zonseRequest = profileId.map(async (profile) => {

        const zonesResponse = await admin?.graphql({
          query: fetchZonesQuery,
          variables: { profileId: profile?.node?.id },
        });
      })




    if (!Array.isArray(profileId) || profileId.length === 0) {
      throw new Error("No profiles provided.");
    }

    const requests = profileId.map(async (profile) => {
      try {
        const zonesResponse = await admin?.graphql({
          query: fetchZonesQuery,
          variables: { profileId: profile?.node?.id },
        });

        if (!zonesResponse || !zonesResponse.data) {
          throw new Error("Invalid response from fetchZonesQuery");
        }
        const results = await Promise.all(zonesResponse);
  console.log(results , "results");

        const locationGroups = zonesResponse?.data?.deliveryProfile?.profileLocationGroups.map((group) => ({
          id: group.locationGroup.id,
          zonesToUpdate: group.locationGroup.locationGroupZones.edges.map((zoneEdge) => ({
            id: zoneEdge.node.zone.id,
            methodDefinitionsToCreate: [
              {
                name: shippingMethodName,
                rateDefinition: {
                  price: {
                    amount: 0,
                    currencyCode: "USD",
                  },
                },
              },
            ],
          })),
        }));

        if (!locationGroups || locationGroups.length === 0) {
          throw new Error("No location groups found for the profile");
        }

        const variables = {
          id: profile.node.id,
          profile: {
            locationGroupsToUpdate: locationGroups,
          },
        };

        const updateResponse = await admin.graphql({
          query: updateMutation,
          variables,
        });

        if (updateResponse.data.deliveryProfileUpdate.userErrors.length > 0) {
          console.error("GraphQL Errors:", updateResponse.data.deliveryProfileUpdate.userErrors);
        }

        return updateResponse;
      } catch (error) {
        console.error("Error processing profile:", profile, error);
        throw error;
      }
    });

    const results = await Promise.all(requests);
    return json({ success: true, results });
  } catch (error) {
    console.error("Error updating profiles:",   error);
    return json({ success: false, error: error.message }, { status: 500 });
  }
};


// Example usage
const profiles = [

];
;


export default function Index() {
  const fetcher = useFetcher();
  const [ShippingMethodName , setShppingMethod ] = useState()
  const [selected, setSelected] = useState();
  const [selectedZones, setSelectedZones] = useState();
  const [selectedProfileData ,setSelectedDataOfProfile] = useState()
console.log(selectedZones,"SelectedZones");
console.log(selectedProfileData  , "orde");

  const  {deliveryProfiles} = useLoaderData()
const [zones , setZones] = useState([])


  const [Profiles , setProfiles] = useState()
  const [profileData, setProfilesData] = useState([])

console.log(zones , "Zones")
console.log(Profiles ,"Profile");

console.log(selected , "SelectedProfiles");


console.log(profileData , "ProfileData")
useEffect(() => {
  if (deliveryProfiles) {
    deliveryProfiles.data?.deliveryProfiles?.edges?.map((item) => {
      setProfilesData(item?.node?.profileLocationGroups);
      setProfiles(deliveryProfiles?.data?.deliveryProfiles?.edges);
      const getSelectedPRofileData = Profiles?.filter((profile)=>profile?.node?.id  === selected)
      const ProfileLocationGroups =  getSelectedPRofileData[0]?.node?.profileLocationGroups
      const GroupLocationZons = ProfileLocationGroups?.flatMap((item, ibndex)=>(item?.locationGroupZones))
      const allZones = GroupLocationZons?.map((item => item?.edges ))
      const allValues = allZones?.map(innerArray => innerArray).flat();
      setSelectedDataOfProfile(getSelectedPRofileData)
      setZones(allValues)
    });
  }
}, [deliveryProfiles]);

const handleSave = () => {
  fetcher.submit(
    { profileId: selectedProfileData, shippingMethodName: ShippingMethodName },
    { method: "post", encType: "application/json" }
  );
};




  // const fetchZonesQuery = `
  //   query GetZonesForProfiles($profileId: ID!) {
  //     deliveryProfile(id: $profileId) {
  //       profileLocationGroups {
  //         locationGroup {
  //           id
  //           locationGroupZones(first: 250) {
  //             edges {
  //               node {
  //                 zone {
  //                   id
  //                   name
  //                 }
  //               }
  //             }
  //           }
  //         }
  //       }
  //     }
  //   }
  // `;


  // const updateMutation = `
  //   mutation UpdateDeliveryProfile($id: ID!, $profile: DeliveryProfileInput!) {
  //     deliveryProfileUpdate(id: $id, profile: $profile) {
  //       profile {
  //         id
  //         name
  //       }
  //       userErrors {
  //         field
  //         message
  //       }
  //     }
  //   }
  // `;

  // const requests = profiles.map(async (profile) => {

  //   const zonesResponse = await admin.graphql({
  //     query: fetchZonesQuery,
  //     variables: { profileId: profile.id },
  //   });

  //   const locationGroups = zonesResponse.data.deliveryProfile.profileLocationGroups.map((group) => ({
  //     id: group.locationGroup.id,
  //     zonesToUpdate: group.locationGroup.locationGroupZones.edges.map((zoneEdge) => ({
  //       id: zoneEdge.node.zone.id,
  //       methodDefinitionsToCreate: [
  //         {
  //           name: ShippingMethodName,
  //           rateDefinition: {
  //             price: {
  //               amount: 0,
  //               currencyCode: "USD",
  //             },
  //           },
  //         },
  //       ],
  //     })),
  //   }));

  //   // Update zones dynamically
  //   const variables = {
  //     id: profile.id,
  //     profile: {
  //       locationGroupsToUpdate: locationGroups,
  //     },
  //   };

  //   return admin.graphql({
  //     query: updateMutation,
  //     variables,
  //   });
  // });

  // try {
  //   const results = await Promise.all(requests);
  //   console.log("Update results:", results);
  // } catch (error) {
  //   console.error("Error updating profiles:", error);
  // }


// Example usage
const profiles = [
  { id: "gid://shopify/DeliveryProfile/123456789" },
  { id: "gid://shopify/DeliveryProfile/987654321" },
];

// Assuming `admin` is your authenticated Shopify Admin API client

// const updateProfileMutation = `
//     mutation UpdateDeliveryProfile($id: ID!, $profile: DeliveryProfileInput!) {
//             deliveryProfileUpdate(id: $id, profile: $profile) {
//               profile {
//                 id
//                 name
//                 profileLocationGroups {
//                   locationGroup {
//                     id
//                     locations(first: 5) {
//                       nodes {
//                         name
//                         address {
//                           country
//                         }
//                       }
//                     }
//                   }
//                   locationGroupZones(first: 10) {
//                     edges {
//                       node {
//                         zone {
//                           id
//                           name
//                         }
//                         methodDefinitions(first: 10) {
//                           edges {
//                             node {
//                               id
//                               name
//                             }
//                           }
//                         }
//                       }
//                     }
//                   }
//                 }
//               }
//               userErrors {
//                 field
//                 message
//               }
//             }
//           }
// `

  return (
    <>

<Page
      divider
      title="Configiration"
      primaryAction={{  onAction: () => handleSave(), content: "Save", disabled: false }}
      actionGroups={
    Profiles?.length
      ? [
          {
            title: "Select Profile",
            actions: Profiles.map((profile) => ({
              content: profile?.node?.name,
              accessibilityLabel: `Select ${profile?.node?.name}`,
              onAction: () => setSelected(profile?.node?.id),
            })),
          },
          {
            title: "Select Zone",
            actions: zones?.length
              ? zones.map((zone) => ({
                  content: zone?.node?.zone?.name,
                  accessibilityLabel: `Select ${zone?.node?.zone?.name}`,
                  onAction: () => setSelectedZones(zone?.node?.zone?.id),
                }))
              : [
                  {
                    content: "Please select a profile",
                    accessibilityLabel: "No zones available",
                    onAction: () => {},
                  },
                ],
          },
        ]
      : []
  }



    >


      <TitleBar title="Marchant Deshboard" >

      </TitleBar>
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
            <BlockStack gap="400">
              <TextField value={ShippingMethodName} onChange={(e)=> setShppingMethod(e) } placeholder="eg: Buy now Ship letter" label="Name of shipping method" />
              <TextField   label="Interjamb ratio" />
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
                Define Order statuses
              </Text>
              <Text as="p" variant="bodyMd">
               Define order statuses for before and after the shipping fee payment.
              </Text>
            </BlockStack>
          </Box>
          <Card roundedAbove="sm">
            <BlockStack gap="400">
              <TextField    label="Horizontal" />
              <TextField label="Interjamb ratio" />
            </BlockStack>
          </Card>
        </InlineGrid>
      </BlockStack>
    </Page>
    {/* <Page>
      <TitleBar title="Remix app template">
        <button variant="primary" onClick={generateProduct}>
          Generate a product
        </button>
      </TitleBar>
      <BlockStack gap="500">
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="500">
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    Congrats on creating a new Shopify app 🎉
                  </Text>
                  <Text variant="bodyMd" as="p">
                    This embedded app template uses{" "}
                    <Link
                      url="https://shopify.dev/docs/apps/tools/app-bridge"
                      target="_blank"
                      removeUnderline
                    >
                      App Bridge
                    </Link>{" "}
                    interface examples like an{" "}
                    <Link url="/app/additional" removeUnderline>
                      additional page in the app nav
                    </Link>
                    , as well as an{" "}
                    <Link
                      url="https://shopify.dev/docs/api/admin-graphql"
                      target="_blank"
                      removeUnderline
                    >
                      Admin GraphQL
                    </Link>{" "}
                    mutation demo, to provide a starting point for app
                    development.
                  </Text>
                </BlockStack>
                <BlockStack gap="200">
                  <Text as="h3" variant="headingMd">
                    Get started with products
                  </Text>
                  <Text as="p" variant="bodyMd">
                    Generate a product with GraphQL and get the JSON output for
                    that product. Learn more about the{" "}
                    <Link
                      url="https://shopify.dev/docs/api/admin-graphql/latest/mutations/productCreate"
                      target="_blank"
                      removeUnderline
                    >
                      productCreate
                    </Link>{" "}
                    mutation in our API references.
                  </Text>
                </BlockStack>
                <InlineStack gap="300">
                  <Button loading={isLoading} onClick={generateProduct}>
                    Generate a product
                  </Button>
                  {fetcher.data?.product && (
                    <Button
                      url={`shopify:admin/products/${productId}`}
                      target="_blank"
                      variant="plain"
                    >
                      View product
                    </Button>
                  )}
                </InlineStack>
                {fetcher.data?.product && (
                  <>
                    <Text as="h3" variant="headingMd">
                      {" "}
                      productCreate mutation
                    </Text>
                    <Box
                      padding="400"
                      background="bg-surface-active"
                      borderWidth="025"
                      borderRadius="200"
                      borderColor="border"
                      overflowX="scroll"
                    >
                      <pre style={{ margin: 0 }}>
                        <code>
                          {JSON.stringify(fetcher.data.product, null, 2)}
                        </code>
                      </pre>
                    </Box>
                    <Text as="h3" variant="headingMd">
                      {" "}
                      productVariantsBulkUpdate mutation
                    </Text>
                    <Box
                      padding="400"
                      background="bg-surface-active"
                      borderWidth="025"
                      borderRadius="200"
                      borderColor="border"
                      overflowX="scroll"
                    >
                      <pre style={{ margin: 0 }}>
                        <code>
                          {JSON.stringify(fetcher.data.variant, null, 2)}
                        </code>
                      </pre>
                    </Box>
                  </>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>
          <Layout.Section variant="oneThird">
            <BlockStack gap="500">
              <Card>
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    App template specs
                  </Text>
                  <BlockStack gap="200">
                    <InlineStack align="space-between">
                      <Text as="span" variant="bodyMd">
                        Framework
                      </Text>
                      <Link
                        url="https://remix.run"
                        target="_blank"
                        removeUnderline
                      >
                        Remix
                      </Link>
                    </InlineStack>
                    <InlineStack align="space-between">
                      <Text as="span" variant="bodyMd">
                        Database
                      </Text>
                      <Link
                        url="https://www.prisma.io/"
                        target="_blank"
                        removeUnderline
                      >
                        Prisma
                      </Link>
                    </InlineStack>
                    <InlineStack align="space-between">
                      <Text as="span" variant="bodyMd">
                        Interface
                      </Text>
                      <span>
                        <Link
                          url="https://polaris.shopify.com"
                          target="_blank"
                          removeUnderline
                        >
                          Polaris
                        </Link>
                        {", "}
                        <Link
                          url="https://shopify.dev/docs/apps/tools/app-bridge"
                          target="_blank"
                          removeUnderline
                        >
                          App Bridge
                        </Link>
                      </span>
                    </InlineStack>
                    <InlineStack align="space-between">
                      <Text as="span" variant="bodyMd">
                        API
                      </Text>
                      <Link
                        url="https://shopify.dev/docs/api/admin-graphql"
                        target="_blank"
                        removeUnderline
                      >
                        GraphQL API
                      </Link>
                    </InlineStack>
                  </BlockStack>
                </BlockStack>
              </Card>
              <Card>
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    Next steps
                  </Text>
                  <List>
                    <List.Item>
                      Build an{" "}
                      <Link
                        url="https://shopify.dev/docs/apps/getting-started/build-app-example"
                        target="_blank"
                        removeUnderline
                      >
                        {" "}
                        example app
                      </Link>{" "}
                      to get started
                    </List.Item>
                    <List.Item>
                      Explore Shopify’s API with{" "}
                      <Link
                        url="https://shopify.dev/docs/apps/tools/graphiql-admin-api"
                        target="_blank"
                        removeUnderline
                      >
                        GraphiQL
                      </Link>
                    </List.Item>
                  </List>
                </BlockStack>
              </Card>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page> */}
    </>
  );
}
