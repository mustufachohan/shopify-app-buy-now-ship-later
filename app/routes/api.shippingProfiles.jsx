export const action = async ({ request }) => {
    try {
        const requestBody = await request.json();
        const { origin, destination, items, currency, locale } = requestBody.rate;

        // Define shipping rates
        const rates = [
            {
                service_name: "Buy now Ship later",
                service_code: "BNSL",
                total_price: "0",
                currency: currency || "USD",
                description: ""
            }
        ];

        return new Response(JSON.stringify({ rates }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    } catch (error) {
        console.error("Error processing shipping rates:", error);
        return new Response(
            JSON.stringify({ error: "Failed to process shipping rates" }),
            { status: 500, headers: { "Content-Type": "application/json" } }
        );
    }
};
