import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const origin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api/",
          "/cart",
          "/orders",
          "/result",
          "/wishlist",
          "/login",
          "/forgot-password",
          "/reset-password",
          "/email-verification",
        ],
      },
    ],
    sitemap: `${origin}/sitemap.xml`,
  };
}
