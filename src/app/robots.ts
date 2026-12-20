import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/templates", "/editor/", "/about"],
        disallow: ["/admin", "/api/"],
      },
    ],
    sitemap: "https://getmyinvites.com/sitemap.xml",
    host: "https://getmyinvites.com",
  };
}
