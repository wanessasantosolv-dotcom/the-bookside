import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  if (process.env.NEXT_PUBLIC_VERCEL_ENV === "preview") return [];
  return ["/entrar", "/privacidade", "/termos"].map((path) => ({ url: `https://the-bookside.vercel.app${path}` }));
}
