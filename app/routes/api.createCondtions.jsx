import { authenticate } from "../shopify.server";
import prisma from "../db.server";
export const action = async ({ request }) => {



  const { admin, session } = await authenticate.admin(request);
  if (!admin) return { error: "Unauthorized" };

  const formData = await request.formData();
  const conditions = JSON.parse(formData.get("conditions"));

  if (!Array.isArray(conditions) || conditions.length === 0) {
    return { error: "Invalid conditions" };
  }


  const dataToInsert = conditions.map((condition) => ({
    type: condition.type,
    value: parseFloat(condition.value),
    discount: parseFloat(condition.discount),
    userId: session.id,
  }));

  try {
    await prisma.condition.createMany({
      data: dataToInsert,
    });

    return { success: "Conditions saved successfully!" };
  } catch (error) {
    return { error: "Database error: " + error.message };
  }
};
