import {
  IndexTable,
  LegacyCard,
  useIndexResourceState,
  Text,
  Badge,
  useBreakpoints,
  Pagination,
  TextField,
  Page,
  InlineStack,
} from "@shopify/polaris";
import { json, useLoaderData, useFetcher, useNavigate } from "@remix-run/react";
import { useState, useCallback, useEffect } from "react";
import prisma from "../db.server.js";
import { authenticate } from "../shopify.server.js";

export const loader = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  try {

    const { baseShippingCharges } = await prisma.session.findFirst({
      where: { id: session.id },
    });
    // Fetch user's countries from the database
    const dbCountries = await prisma.countries.findMany({
      where: { userId: session.id },
    });
    const getPricingpalain = await prisma.plan.findFirst({ where: { userId: session.id } })

    // Fetch all country data from the external API
    const countriesData = await fetch(
      "https://countriesnow.space/api/v0.1/countries/positions",
    );
    const response = await countriesData.json();
    const { data } = response;

    // Create a map of database countries for quick lookup
    const countryShippingMap = new Map(
      dbCountries.map((country) => [
        country.code,
        { name: country.name, shippingFee: country.shippingFee },
      ]),
    );


    const allCountries = data.map((cntry) => ({
      id: cntry.iso2,
      name: countryShippingMap.get(cntry.iso2)?.name || cntry.name,
      code: cntry.iso2,
      shippingFee: countryShippingMap.get(cntry.iso2)?.shippingFee || "",
    }));
    return json({ countries: allCountries, baseShippingCharges, getPricingpalain });
  } catch (e) {
    console.log(e, "error");
    return json({ err: e })
  }

};


export const action = async ({ request }) => {
  const { session } = await authenticate.admin(request);
  const formData = await request.formData();
  const countryId = formData.get("id");
  const name = formData.get("name");
  const shippingFee = parseFloat(formData.get("shippingFee"));


  await prisma.countries.upsert({
    where: { code_userId: { code: countryId, userId: session.id } },
    update: { name, shippingFee },
    create: { code: countryId, name, shippingFee, userId: session.id },
  });

  return json({ success: true });
};

export default function CountryIndexTable() {
  const { countries, baseShippingCharges, getPricingpalain } = useLoaderData();
  const resourceName = { singular: "country", plural: "countries" };
  const fetcher = useFetcher();


  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;


  const [searchQuery, setSearchQuery] = useState("");


  const [editedData, setEditedData] = useState({});


  const filteredCountries = countries.filter(
    (country) =>
      country.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      country.code.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const totalPages = Math.ceil(filteredCountries.length / itemsPerPage);

  const navigate = useNavigate()
  useEffect(() => {

    if (!getPricingpalain || Object.keys(getPricingpalain).length === 0) {
      navigate('/app/pricing');
    }
  }, [getPricingpalain, navigate]);
  console.log(getPricingpalain, "getPricingpalain3");

  const paginatedCountries = filteredCountries.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const { selectedResources, allResourcesSelected, handleSelectionChange } =
    useIndexResourceState(paginatedCountries);


  const handleSearchChange = useCallback((value) => {
    setSearchQuery(value);
    setCurrentPage(1); // Reset to first page when searching
  }, []);

  // Handle input change for editing
  const handleInputChange = (id, field, value) => {
    setEditedData((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  // Save edited data
  const handleSave = (id) => {
    const updatedCountry = editedData[id];

    if (!updatedCountry) return;

    const originalCountry = countries.find((c) => c.id === id); // Get original country data

    fetcher.submit(
      {
        id,
        name: updatedCountry.name ?? originalCountry.name, // Use original name if not edited
        shippingFee: updatedCountry.shippingFee ?? originalCountry.shippingFee, // Use original shippingFee if not edited
      },
      { method: "POST" },
    );

    // Clear local state after saving
    setEditedData((prev) => {
      const newData = { ...prev };
      delete newData[id];
      return newData;
    });
  };

  const rowMarkup = paginatedCountries.map(
    ({ id, name, code, shippingFee }, index) => (
      <IndexTable.Row
        id={id}
        key={id}
        selected={selectedResources.includes(id)}
        position={index}
      >
        {/* Editable Name */}
        <IndexTable.Cell>
          <TextField
            value={editedData[id]?.name ?? name}
            onChange={(value) => handleInputChange(id, "name", value)}
            onBlur={() => handleSave(id)}
            autoComplete="off"
          />
        </IndexTable.Cell>

        {/* Country Code */}
        <IndexTable.Cell>
          <InlineStack align="center">{code}</InlineStack>
        </IndexTable.Cell>

        {/* Editable Shipping Fee */}
        <IndexTable.Cell>
          <TextField
            value={editedData[id]?.shippingFee ?? shippingFee}
            type="number"
            onChange={(value) => handleInputChange(id, "shippingFee", value)}
            placeholder={`${baseShippingCharges} by default base price`}
            onBlur={() => handleSave(id)}
            autoComplete="off"
          />
        </IndexTable.Cell>
      </IndexTable.Row>
    ),
  );

  return (
    <Page>
      <LegacyCard>
        {/* Search Bar */}
        <div>
          <div style={{ padding: "16px" }}>
            <TextField
              label="Search Countries"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search by country name or code..."
              autoComplete="off"
            />
          </div>
          {/* Table */}
          <IndexTable
            condensed={useBreakpoints().smDown}
            resourceName={resourceName}
            itemCount={filteredCountries.length}
            selectedItemsCount={
              allResourcesSelected ? "All" : selectedResources.length
            }
            onSelectionChange={handleSelectionChange}
            selectable={false}
            headings={[
              { title: "Country Name" },
              { title: "Country Code", alignment: "center" },
              { title: "Shipping Fee", alignment: "center" },
            ]}
          >
            {rowMarkup}
          </IndexTable>
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                position: "fixed",
                bottom: 0,
                zIndex: 999,
              }}
            >
              <Pagination
                hasPrevious={currentPage > 1}
                onPrevious={() =>
                  setCurrentPage((prev) => Math.max(prev - 1, 1))
                }
                hasNext={currentPage < totalPages}
                onNext={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
              />
            </div>
          )}
        </div>
      </LegacyCard>
    </Page>
  );
}
