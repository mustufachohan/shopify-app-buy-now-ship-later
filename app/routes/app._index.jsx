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
  Badge,
  Spinner,
  Icon,

} from "@shopify/polaris";
import { TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { CreditCardCancelIcon , DeleteIcon } from '@shopify/polaris-icons'
import {
  DuplicateIcon

} from '@shopify/polaris-icons';
import {
  ArchiveIcon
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
                            rateProvider {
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



    const  { data, errors } = await response.json();

    if (errors) {
      console.error("GraphQL Errors:", errors);
      throw new Response("GraphQL Error: " + JSON.stringify(errors), { status: 500 });
    }

    if (data?.deliveryProfiles) {
      return json({ deliveryProfiles: data.deliveryProfiles });
    }

    throw new Response("No delivery profiles found", { status: 404 });

  } catch (error) {
    console.error("Error fetching delivery profiles:", error);
    throw new Response("Failed to fetch delivery profiles", { status: 500 });
  }
};


  export const action = async ({ request }) => {
    const { session, admin } = await authenticate.admin(request);
    const formData = await request.formData();
    const shippingMethod = formData.get("ShippingMethodName");
    const selectedProfile = formData.get("selectedProfile");
    const pars = JSON.parse(selectedProfile); // Selected profiles array
    const selectedZones = formData.get("selectedZones");

    console.log(pars, "parsedProfiles");
    console.log(selectedZones, "selectedZones");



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

  //   const update = `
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

    try {
      if (!Array.isArray(pars) || pars.length === 0) {
        throw new Error("No profiles provided.");
      }


      // const zonesResponses = await Promise.all(
      //   pars.map(async (profile) => {
      //     return await admin?.graphql({
      //       query: fetchZonesQuery,
      //       variables: { profileId: profile.id },
      //     });
      //   })
      // );

      // console.log(zonesResponses, "zonesResponses");




        const results = await Promise.all(
          pars?.map(async (profile) => {
            console.log(profile,"profile");

            const variables = {
              id: String(profile?.id),
              profile: {
                locationGroupsToUpdate: profile.profileLocationGroups.map((group) => ({
                  id: group.locationGroup.id,
                  zonesToUpdate: group.locationGroupZones.edges.map((zoneEdge) => ({
                    id: zoneEdge.node.zone.id,
                    methodDefinitionsToCreate: [
                      {
                        name: shippingMethod,
                        rateDefinition: {
                          price: {
                            amount: 0.0,
                            currencyCode: "USD",
                          },
                        },
                      },
                    ],
                  })),
                })),
              },
            };


            try {
              const query =  admin.graphql(`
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
                {variables:variables}
              `

            )
              const response = await admin.graphql(query ,   variables);
              const data = await response.json();
              if (data.errors || data.data.deliveryProfileUpdate.userErrors.length > 0) {
                console.error("Errors:", data.errors || data.data.deliveryProfileUpdate.userErrors);
              } else {
                console.log("Updated Profile:", data.data.deliveryProfileUpdate.profile);
              }
              return data;
            } catch (error) {
              console.error("Error updating profile:", profile.id, await  error);
              return null;
            }
          })
        );

        console.log(results);


      // const requests = pars.map(async (profile, index) => {
      //   try {
      //     const zonesResponse = zonesResponses[index];

      //     if (!zonesResponse || !zonesResponse.data) {
      //       throw new Error("Invalid response from fetchZonesQuery");
      //     }

      //     const locationGroups = zonesResponse.data.deliveryProfile?.profileLocationGroups.map((group) => ({
      //       id: group.locationGroup.id,
      //       zonesToUpdate: group.locationGroup.locationGroupZones.edges.map((zoneEdge) => ({
      //         id: zoneEdge.node.zone.id,
      //         methodDefinitionsToCreate: [
      //           {
      //             name: shippingMethod,
      //             rateDefinition: {
      //               price: {
      //                 amount: 0,
      //                 currencyCode: "USD",
      //               },
      //             },
      //           },
      //         ],
      //       })),
      //     }));

      //     if (!locationGroups || locationGroups.length === 0) {
      //       throw new Error("No location groups found for the profile");
      //     }

      //     const variables = {
      //       id: profile.id,
      //       profile: {
      //         locationGroupsToUpdate: locationGroups,
      //       },
      //     };

      //     const updateResponse = await admin.graphql({
      //       query: updateMutation,
      //       variables,
      //     });

      //     if (updateResponse.data.deliveryProfileUpdate.userErrors.length > 0) {
      //       console.error("GraphQL Errors:", updateResponse.data.deliveryProfileUpdate.userErrors);
      //     }

      //     return updateResponse;
      //   } catch (error) {
      //     console.error("Error processing profile:", profile , error.json());
      //     return json(
      //       {
      //         success: false,
      //         error: {
      //           message: error.message,
      //           stack: error.stack,
      //         },
      //       },
      //       { status: 500 }
      //     );

      //   }
      // });

      // const results = await Promise.all(requests);

      return json({ success: true,  });
    } catch (error) {
      console.error("Error updating profiles:",  error);
      return json({ success: false, error: error.message }, { status: 500 });
    }
  };







export default function Index() {
  const fetcher = useFetcher();
  const [ShippingMethodName , setShppingMethod ] = useState()
  const [selected, setSelected] = useState([]);
  const [selectedZones, setSelectedZones] = useState([]);
  const [selectedProfileData ,setSelectedDataOfProfile] = useState()
const isLoading = fetcher.state === "loading" || fetcher.state === "submitting"
console.log(selected);


  const  {deliveryProfiles} = useLoaderData()

console.log(deliveryProfiles , "deliveryProfiles");



  const [Profiles , setProfiles] = useState()
  const [profileData, setProfilesData] = useState([])



// const getSelectedPRofileData = Profiles?.find((profile)=>profile?.node?.id  === selected)


const getSelectedPRofileData = Profiles?.filter((profile) =>
  selected?.some((item) => item?.id === profile?.node?.id)
);


if(getSelectedPRofileData) {

  const profileLocationGroups = getSelectedPRofileData?.flatMap(profile => profile.node?.profileLocationGroups) || [];
console.log(profileLocationGroups);

var allZones = profileLocationGroups.flatMap(group =>
  group?.locationGroupZones?.edges?.map(zoneEdge => ({
    id: zoneEdge.node.zone.id,
    name: zoneEdge.node.zone.name,
    methods: zoneEdge.node.methodDefinitions.edges.map(method => ({
      id: method.node.id,
      name: method.node.name
    }))
  })) || []
);


  }

console.log(allZones , "allZones");




useEffect(() => {
  if (deliveryProfiles) {
    setProfiles(deliveryProfiles?.edges);

    deliveryProfiles?.edges?.map((item) => {
      setProfilesData(item?.node?.profileLocationGroups);
    });
  }
}, [deliveryProfiles]);

const handleSave = () => {
  const formData = new FormData()
   formData.append("selectedProfile" , JSON.stringify(selected))
  formData.append("selectedZones" , selectedZones)
  formData.append("ShippingMethodName" , ShippingMethodName)


  fetcher.submit(formData, {
    method: "POST",
    encType: "multipart/form-data",
  });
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

const [getSelectedPRofileDatas, setGetSelectedProfileData] = useState([]);
const deleteTt = (itemId) => {

  const updatedSelected = selected?.filter((id) => id !== itemId);
  setSelected(updatedSelected);


  const updatedProfiles = getSelectedPRofileData?.filter(
    (profile) => profile.node.id !== itemId
  );
  setGetSelectedProfileData(updatedProfiles);
};
const profiles = [
  { id: "gid://shopify/DeliveryProfile/123456789" },
  { id: "gid://shopify/DeliveryProfile/987654321" },
];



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
      titleMetadata={getSelectedPRofileData && (
        <>
          {getSelectedPRofileData?.slice(0, 3).map((item, index) => (
            <Badge key={item?.node?.id}>
              <span
                onClick={() => deleteTt(item?.node?.id)}
                style={{
                  display: "flex",
                  marginLeft: "3px",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                {item?.node?.name} <Icon source={DeleteIcon} />
              </span>
            </Badge>
          ))}

          {getSelectedPRofileData?.length > 3 && (
            <Badge>+{getSelectedPRofileData?.length - 3} more</Badge>
          )}
        </>
      )}
      primaryAction={{  onAction: () => handleSave(), content: "Save", disabled: false }}
      actionGroups={
    Profiles?.length
      ? [
          {
            title: "Select Profile",
            actions: Profiles.map((profile) => ({
              content: profile?.node?.name,
              accessibilityLabel: `Select ${profile?.node?.name}`,
              onAction: () => setSelected((prev) =>
                prev.some((item) => item.id === profile?.node?.id)
                  ? prev.filter((item) => item?.id !== profile?.node?.id)
                  : [...prev, profile.node]
              )
            })),



          },
          {
            title: "Select Zone",
            actions: allZones?.length
              ? allZones?.map((zone) => ({
                  content: zone?.name,
                  accessibilityLabel: `Select ${zone?.name}`,
                  onAction: () => setSelectedZones(zone?.id),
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

      {  isLoading  ?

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
      <div style={{display:"flex" , justifyContent:"center" , alignItems:"center"}} >
      <Spinner accessibilityLabel="Loading" size="large" />
      </div>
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
  :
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

}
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
