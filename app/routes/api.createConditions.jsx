import { authenticate } from "../shopify.server.js";
import prisma from "../db.server.js";
import { json } from "@remix-run/node";

export const loader = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  if (!admin) return { error: "Unauthorized" };
  const { shop } = session;

  const allConditions = await prisma.condition.findMany({
    where: { userId: session.id },
    select: { discount: true, value: true, type: true, priority: true },
  });

  return json({ allConditions });
};

export const action = async ({ request }) => {
  const { admin, session } = await authenticate.admin(request);
  if (!admin) return { error: "Unauthorized" };

  const formData = await request.formData();
  const conditions = JSON.parse(formData.get("conditions"));
  console.log(conditions, "conditions");

  if (!Array.isArray(conditions)) {
    return { error: "Invalid conditions" };
  }

  await prisma.condition.deleteMany({ where: { userId: session.id } });
  const dataToInsert = conditions.map((condition, ind) => ({
    type: condition.type,
    value: parseFloat(condition.value),
    discount: parseFloat(condition.discount),
    userId: session.id,
    priority: condition.priority || ind + 1,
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
