import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === "preview") return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/"] }, sitemap: "https://the-bookside.vercel.app/sitemap.xml" };
}
