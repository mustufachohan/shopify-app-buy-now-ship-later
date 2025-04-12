import {
  json,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
  useNavigate,
} from "@remix-run/react";
import { useEffect } from "react";
import { authenticate } from "./shopify.server";

export async function loader({ request }) {
  const url = new URL(request.url);
  const { session, admin } = await authenticate.admin(request);
  const { shop, accessToken } = session;
  const apiKey = process.env.SHOPIFY_API_KEY || "";

  const existingPlan = await prisma.plan.findFirst({
    where: { userId: session?.id },

  });

  return json({ existingPlan })
}
export default function App() {

  const { existingPlan } = useLoaderData();
  const navigate = useNavigate();

  useEffect(() => {

    if (!existingPlan) {
      navigate("/app/pricing", { newContext: true });
    }
  }, [existingPlan]);
  return (
    <html>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link rel="preconnect" href="https://cdn.shopify.com/" />
        <link
          rel="stylesheet"
          href="https://cdn.shopify.com/static/fonts/inter/v4/styles.css"
        />
        <Meta />
        <Links />
      </head>
      <body>

        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}
