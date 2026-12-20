import type { MetadataRoute } from "next";
import { createClient } from "@/utils/supabase/server";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://getmyinvites.com";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: base, lastModified: new Date(), changeFrequency: "weekly", priority: 1.0 },
    { url: `${base}/templates`, lastModified: new Date(), changeFrequency: "daily", priority: 0.95 },
    { url: `${base}/about`, lastModified: new Date(), changeFrequency: "monthly", priority: 0.5 },
  ];

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("templates")
      .select("slug, updated_at, created_at")
      .eq("is_active", true);

    const templateRoutes: MetadataRoute.Sitemap = (data || []).map((t) => ({
      url: `${base}/editor/${encodeURIComponent(t.slug)}`,
      lastModified: new Date(t.updated_at || t.created_at || Date.now()),
      changeFrequency: "weekly",
      priority: 0.9,
    }));

    return [...staticRoutes, ...templateRoutes];
  } catch {
    return staticRoutes;
  }
}
