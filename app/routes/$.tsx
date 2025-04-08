// app/routes/$.tsx

import { json } from "@remix-run/node";

export async function loader() {
  return json({ error: "Not found" }, { status: 404 });
}

export default function NotFoundPage() {
  return (
    <div style={{ padding: 20 }}>
      <h1>404 - Page Not Found</h1>
      <p>The page you're looking for does not exist.</p>
    </div>
  );
}
